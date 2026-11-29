package com.upmarket.catalogo.infrastructure.adapters.out.busqueda;

import com.upmarket.catalogo.application.port.out.BuscadorPublicacionPort;
import com.upmarket.catalogo.application.port.out.CoincidenciaBusqueda;
import com.upmarket.catalogo.domain.model.Publicacion;
import com.upmarket.catalogo.domain.model.Texto;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import org.apache.lucene.analysis.Analyzer;
import org.apache.lucene.analysis.TokenStream;
import org.apache.lucene.analysis.core.LowerCaseFilter;
import org.apache.lucene.analysis.core.LowerCaseFilterFactory;
import org.apache.lucene.analysis.core.StopFilter;
import org.apache.lucene.analysis.custom.CustomAnalyzer;
import org.apache.lucene.analysis.es.SpanishAnalyzer;
import org.apache.lucene.analysis.miscellaneous.ASCIIFoldingFilter;
import org.apache.lucene.analysis.miscellaneous.ASCIIFoldingFilterFactory;
import org.apache.lucene.analysis.miscellaneous.PerFieldAnalyzerWrapper;
import org.apache.lucene.analysis.snowball.SnowballFilter;
import org.apache.lucene.analysis.standard.StandardTokenizer;
import org.apache.lucene.analysis.standard.StandardTokenizerFactory;
import org.apache.lucene.analysis.tokenattributes.CharTermAttribute;
import org.tartarus.snowball.ext.SpanishStemmer;
import org.apache.lucene.document.Document;
import org.apache.lucene.document.Field;
import org.apache.lucene.document.StringField;
import org.apache.lucene.document.TextField;
import org.apache.lucene.index.IndexWriter;
import org.apache.lucene.index.IndexWriterConfig;
import org.apache.lucene.index.IndexableField;
import org.apache.lucene.index.Term;
import org.apache.lucene.search.BooleanClause.Occur;
import org.apache.lucene.search.BooleanQuery;
import org.apache.lucene.search.BoostQuery;
import org.apache.lucene.search.FuzzyQuery;
import org.apache.lucene.search.IndexSearcher;
import org.apache.lucene.search.PrefixQuery;
import org.apache.lucene.search.Query;
import org.apache.lucene.search.ScoreDoc;
import org.apache.lucene.search.SearcherManager;
import org.apache.lucene.search.TermQuery;
import org.apache.lucene.search.TopDocs;
import org.apache.lucene.store.ByteBuffersDirectory;
import org.apache.lucene.store.Directory;

/**
 * Búsqueda con Apache Lucene dentro del mismo proceso: sin servidor, sin puerto, sin red.
 *
 * <p>El índice vive <b>en memoria</b> y se reconstruye desde la base de datos al arrancar. Para este
 * catálogo eso son milisegundos, y a cambio desaparecen el volumen en disco, los permisos y los
 * índices rancios.
 *
 * <p>Qué aporta sobre el {@code LIKE '%texto%'} anterior:
 * <ul>
 *   <li><b>Analizador español</b> ({@link SpanishAnalyzer}): quita tildes, mayúsculas y palabras
 *       vacías, y reduce a la raíz, así que «cafes» encuentra «Café» y «Programadores» encuentra
 *       «programar».</li>
 *   <li><b>BM25</b>: ordena por relevancia y no por fecha, con el título pesando más que la
 *       descripción.</li>
 *   <li><b>Tolerancia a errores</b> ({@link FuzzyQuery}): «ledsss» encuentra «leds».</li>
 *   <li><b>Prefijos</b> ({@link PrefixQuery}): «calcul» encuentra «calculadora» mientras se escribe.
 *       Va sobre un campo aparte sin lematizar, porque un prefijo sobre raíces («calcul» → «calculador»)
 *       no es lo que la persona escribió.</li>
 *   <li><b>Equivalencias</b> del archivo de sinónimos: «bolso» encuentra una mochila.</li>
 * </ul>
 *
 * <p>Los sinónimos se expanden aquí, en Java, y no con {@code SynonymGraphFilter}. La razón es de
 * diseño, no de rendimiento: así cada línea del archivo es un grupo independiente y no hay forma de
 * que dos grupos se fusionen por compartir una etiqueta, que es exactamente el defecto que tuvo el
 * léxico anterior.
 */
public class BuscadorLuceneAdapter implements BuscadorPublicacionPort {

    private static final String CAMPO_ID = "id";
    private static final String CAMPO_TITULO = "titulo";
    private static final String CAMPO_DESCRIPCION = "descripcion";
    private static final String CAMPO_CATEGORIA = "categoria";
    private static final String CAMPO_TITULO_PREFIJO = "titulo_prefijo";
    private static final String CAMPO_DESCRIPCION_PREFIJO = "descripcion_prefijo";

    /** Por debajo de este largo, dos ediciones de distancia alcanzan casi cualquier palabra. */
    private static final int LARGO_MINIMO_FUZZY = 6;
    private static final int EDICIONES_FUZZY = 2;

    /** Un prefijo más corto que esto coincide con media descripción. */
    private static final int LARGO_MINIMO_PREFIJO = 4;

    private static final float PESO_TITULO = 3f;
    private static final float PESO_DESCRIPCION = 1f;
    private static final float PESO_CATEGORIA = 1.5f;
    private static final float PESO_FUZZY = 0.3f;
    private static final float PESO_PREFIJO_TITULO = 0.9f;
    private static final float PESO_PREFIJO_DESCRIPCION = 0.3f;

    private static final String RECURSO_SINONIMOS = "/busqueda/sinonimos.txt";

    private final Analyzer analizadorEspanol;
    private final Analyzer analizadorPrefijos;
    private final Analyzer analizador;
    private final IndexWriter escritor;
    private final SearcherManager buscador;
    private final Map<String, List<String>> sinonimos;

    public BuscadorLuceneAdapter() {
        this(leerSinonimos());
    }

    public BuscadorLuceneAdapter(Map<String, List<String>> sinonimos) {
        this.sinonimos = Map.copyOf(sinonimos);
        try {
            this.analizadorEspanol = new AnalizadorTextoEspanol();
            this.analizadorPrefijos = CustomAnalyzer.builder()
                    .withTokenizer(StandardTokenizerFactory.class)
                    .addTokenFilter(LowerCaseFilterFactory.class)
                    .addTokenFilter(ASCIIFoldingFilterFactory.class)
                    .build();
            this.analizador = new PerFieldAnalyzerWrapper(analizadorEspanol, Map.of(
                    CAMPO_TITULO_PREFIJO, analizadorPrefijos,
                    CAMPO_DESCRIPCION_PREFIJO, analizadorPrefijos));
            Directory directorio = new ByteBuffersDirectory();
            IndexWriterConfig configuracion = new IndexWriterConfig(analizador);
            configuracion.setOpenMode(IndexWriterConfig.OpenMode.CREATE_OR_APPEND);
            this.escritor = new IndexWriter(directorio, configuracion);
            this.buscador = new SearcherManager(escritor, null);
        } catch (IOException e) {
            throw new UncheckedIOException("No se pudo abrir el índice de búsqueda", e);
        }
    }

    @Override
    public void indexar(Publicacion publicacion) {
        if (publicacion.getId() == null) return;
        Document documento = documento(publicacion);
        escribir(() -> escritor.updateDocument(new Term(CAMPO_ID, String.valueOf(publicacion.getId())), documento));
    }

    @Override
    public void retirar(long id) {
        escribir(() -> escritor.deleteDocuments(new Term(CAMPO_ID, String.valueOf(id))));
    }

    @Override
    public void reindexar(List<Publicacion> publicaciones) {
        escribir(() -> {
            escritor.deleteAll();
            for (Publicacion publicacion : publicaciones) {
                if (publicacion.getId() != null) escritor.addDocument(documento(publicacion));
            }
        });
    }

    @Override
    public List<CoincidenciaBusqueda> buscar(String consulta, int limite) {
        Query consultaDeLucene = construirConsulta(consulta);
        if (consultaDeLucene == null) return List.of();

        IndexSearcher buscadorActual = null;
        try {
            buscadorActual = buscador.acquire();
            TopDocs encontrados = buscadorActual.search(consultaDeLucene, limite);
            List<CoincidenciaBusqueda> coincidencias = new ArrayList<>(encontrados.scoreDocs.length);
            for (ScoreDoc coincidencia : encontrados.scoreDocs) {
                IndexableField campo = buscadorActual.storedFields().document(coincidencia.doc).getField(CAMPO_ID);
                if (campo != null) {
                    coincidencias.add(new CoincidenciaBusqueda(Long.parseLong(campo.stringValue()), coincidencia.score));
                }
            }
            return coincidencias;
        } catch (IOException e) {
            throw new UncheckedIOException("No se pudo consultar el índice de búsqueda", e);
        } finally {
            liberar(buscadorActual);
        }
    }

    /**
     * Cada palabra escrita se exige (AND) y dentro de cada palabra vale cualquiera de sus formas: la
     * literal, sus sinónimos, el prefijo mientras se escribe y —si es larga— sus variantes a dos
     * ediciones de distancia. El orden final lo pone BM25 con los pesos de cada forma.
     */
    private Query construirConsulta(String consulta) {
        BooleanQuery.Builder raiz = new BooleanQuery.Builder();
        boolean hayCondiciones = false;

        for (String palabra : palabras(consulta)) {
            BooleanQuery.Builder alternativas = new BooleanQuery.Builder();
            boolean aporta = false;

            for (String variante : variantes(palabra)) {
                for (String termino : terminos(analizadorEspanol, variante)) {
                    alternativas.add(new BoostQuery(new TermQuery(new Term(CAMPO_TITULO, termino)), PESO_TITULO),
                            Occur.SHOULD);
                    alternativas.add(new BoostQuery(new TermQuery(new Term(CAMPO_DESCRIPCION, termino)), PESO_DESCRIPCION),
                            Occur.SHOULD);
                    aporta = true;
                }
            }

            for (String termino : terminos(analizadorPrefijos, palabra)) {
                if (termino.length() >= LARGO_MINIMO_FUZZY) {
                    // La tolerancia a errores va sobre el texto tal cual y no sobre la raíz: «ledsss» tiene
                    // que llegar a «leds», y el lematizador convierte «leds» en «led», demasiado lejos.
                    alternativas.add(new BoostQuery(
                            new FuzzyQuery(new Term(CAMPO_TITULO_PREFIJO, termino), EDICIONES_FUZZY), PESO_FUZZY),
                            Occur.SHOULD);
                    alternativas.add(new BoostQuery(
                            new FuzzyQuery(new Term(CAMPO_DESCRIPCION_PREFIJO, termino), EDICIONES_FUZZY), PESO_FUZZY),
                            Occur.SHOULD);
                    aporta = true;
                }
            }

            // La categoría también es texto buscable: «libro» encuentra «Clean Code» porque su categoría es
            // Libros, aunque el aviso no use esa palabra. No toca la base de datos: es un campo del índice.
            for (String termino : terminos(analizadorEspanol, palabra)) {
                alternativas.add(new BoostQuery(new TermQuery(new Term(CAMPO_CATEGORIA, termino)), PESO_CATEGORIA),
                        Occur.SHOULD);
                aporta = true;
            }

            if (palabra.length() >= LARGO_MINIMO_PREFIJO) {
                for (String prefijo : terminos(analizadorPrefijos, palabra)) {
                    alternativas.add(new BoostQuery(
                            new PrefixQuery(new Term(CAMPO_TITULO_PREFIJO, prefijo)), PESO_PREFIJO_TITULO), Occur.SHOULD);
                    alternativas.add(new BoostQuery(
                            new PrefixQuery(new Term(CAMPO_DESCRIPCION_PREFIJO, prefijo)), PESO_PREFIJO_DESCRIPCION),
                            Occur.SHOULD);
                    aporta = true;
                }
            }

            if (aporta) {
                raiz.add(alternativas.build(), Occur.MUST);
                hayCondiciones = true;
            }
        }

        return hayCondiciones ? raiz.build() : null;
    }

    /** La palabra escrita más los términos que el archivo declara equivalentes. */
    private List<String> variantes(String palabra) {
        List<String> grupo = sinonimos.get(palabra);
        if (grupo == null || grupo.isEmpty()) return List.of(palabra);
        LinkedHashSet<String> unicas = new LinkedHashSet<>(grupo);
        unicas.add(palabra);
        return List.copyOf(unicas);
    }

    /** Términos tal como los guarda el índice: la consulta y el documento pasan por el mismo analizador. */
    private static List<String> terminos(Analyzer analizador, String texto) {
        List<String> terminos = new ArrayList<>();
        try (TokenStream flujo = analizador.tokenStream(CAMPO_TITULO, texto)) {
            CharTermAttribute atributo = flujo.addAttribute(CharTermAttribute.class);
            flujo.reset();
            while (flujo.incrementToken()) terminos.add(atributo.toString());
            flujo.end();
        } catch (IOException e) {
            throw new UncheckedIOException("No se pudo analizar el texto de búsqueda", e);
        }
        return terminos;
    }

    private static List<String> palabras(String consulta) {
        String normalizada = Texto.normalizar(consulta);
        if (normalizada.isEmpty()) return List.of();
        List<String> palabras = new ArrayList<>();
        for (String palabra : normalizada.split(" ")) {
            if (!palabra.isEmpty()) palabras.add(palabra);
        }
        return palabras;
    }

    private static Document documento(Publicacion publicacion) {
        Document documento = new Document();
        documento.add(new StringField(CAMPO_ID, String.valueOf(publicacion.getId()), Field.Store.YES));
        documento.add(new TextField(CAMPO_TITULO, texto(publicacion.getTitulo()), Field.Store.NO));
        documento.add(new TextField(CAMPO_DESCRIPCION, texto(publicacion.getDescripcion()), Field.Store.NO));
        documento.add(new TextField(CAMPO_CATEGORIA, texto(publicacion.getCategoria()), Field.Store.NO));
        documento.add(new TextField(CAMPO_TITULO_PREFIJO, texto(publicacion.getTitulo()), Field.Store.NO));
        documento.add(new TextField(CAMPO_DESCRIPCION_PREFIJO, texto(publicacion.getDescripcion()), Field.Store.NO));
        return documento;
    }

    private static String texto(String valor) {
        return valor == null ? "" : valor;
    }

    private void escribir(Escritura escritura) {
        try {
            escritura.ejecutar();
            escritor.commit();
            buscador.maybeRefresh();
        } catch (IOException e) {
            throw new UncheckedIOException("No se pudo actualizar el índice de búsqueda", e);
        }
    }

    private void liberar(IndexSearcher buscadorActual) {
        if (buscadorActual == null) return;
        try {
            buscador.release(buscadorActual);
        } catch (IOException e) {
            throw new UncheckedIOException("No se pudo liberar el buscador", e);
        }
    }

    /**
     * Lee el archivo de sinónimos: una línea por grupo, términos separados por comas, {@code #} para
     * comentarios. Si el recurso falta, la aplicación no arranca: es un error de empaquetado, y
     * degradar en silencio dejaría la búsqueda sin equivalencias sin que nadie lo note.
     */
    static Map<String, List<String>> leerSinonimos() {
        try (InputStream entrada = BuscadorLuceneAdapter.class.getResourceAsStream(RECURSO_SINONIMOS)) {
            if (entrada == null) {
                throw new IllegalStateException("Falta el recurso " + RECURSO_SINONIMOS);
            }
            return interpretar(new String(entrada.readAllBytes(), StandardCharsets.UTF_8));
        } catch (IOException e) {
            throw new UncheckedIOException("No se pudo leer " + RECURSO_SINONIMOS, e);
        }
    }

    static Map<String, List<String>> interpretar(String contenido) {
        List<List<String>> grupos = new ArrayList<>();
        for (String linea : contenido.split("\\R")) {
            String limpia = linea.strip();
            if (limpia.isEmpty() || limpia.startsWith("#")) continue;
            List<String> grupo = new ArrayList<>();
            for (String termino : limpia.split(",")) {
                String normalizado = Texto.normalizar(termino);
                if (!normalizado.isEmpty()) grupo.add(normalizado);
            }
            if (grupo.size() >= 2) grupos.add(List.copyOf(grupo));
        }

        Map<String, List<String>> porTermino = new LinkedHashMap<>();
        for (List<String> grupo : grupos) {
            LinkedHashSet<String> union = new LinkedHashSet<>(grupo);
            // Un término que aparece en dos grupos une esos grupos: es la única fusión que existe.
            for (List<String> otro : grupos) {
                if (!Collections.disjoint(otro, union)) union.addAll(otro);
            }
            List<String> congelado = List.copyOf(union);
            for (String termino : union) {
                porTermino.put(termino, congelado);
            }
        }
        return porTermino;
    }

    @FunctionalInterface
    private interface Escritura {
        void ejecutar() throws IOException;
    }

    /**
     * Analizador del texto buscable: minúsculas, sin tildes, sin palabras vacías y con la raíz del
     * stemmer Snowball completo de español.
     *
     * <p>No se usa {@link SpanishAnalyzer} porque aplica el lematizador «light», que no unifica «cafes»
     * con «café». La lista de palabras vacías sí se reutiliza de él: es la misma que usa el idioma.
     */
    private static final class AnalizadorTextoEspanol extends Analyzer {

        @Override
        protected TokenStreamComponents createComponents(String campo) {
            StandardTokenizer separador = new StandardTokenizer();
            TokenStream flujo = new LowerCaseFilter(separador);
            flujo = new ASCIIFoldingFilter(flujo);
            flujo = new StopFilter(flujo, SpanishAnalyzer.getDefaultStopSet());
            flujo = new SnowballFilter(flujo, new SpanishStemmer());
            return new TokenStreamComponents(separador, flujo);
        }
    }
}
