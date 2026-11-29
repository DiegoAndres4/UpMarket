package com.upmarket.catalogo.application;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.upmarket.catalogo.application.port.in.command.BuscarQuery;
import com.upmarket.catalogo.application.port.out.FiltroPublicacion;
import com.upmarket.catalogo.domain.model.Publicacion;
import com.upmarket.catalogo.infrastructure.config.DatosDemoSeeder;
import com.upmarket.catalogo.infrastructure.perfil.Perfil;
import com.upmarket.catalogo.infrastructure.perfil.PerfilRepository;
import com.upmarket.catalogo.infrastructure.storage.AlmacenFotosLocal;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

/**
 * Medidor de la calidad de la búsqueda: la vara con la que se juzga cualquier intento de mejorarla.
 *
 * <p>Ejecuta las consultas de {@code src/test/resources/busqueda/evaluacion.csv} contra el catálogo de
 * datos demo y reporta <b>precisión@5, recall@5 y MRR</b>. No mide si el resultado "se ve bonito":
 * mide si aparece lo que una persona esperaría.
 *
 * <p>Vive en el paquete {@code application} a propósito, para reutilizar {@link Escenario}, que es el
 * mismo armado que usan los tests del servicio: así la evaluación no mide un cableado distinto del
 * que corre el producto.
 *
 * <p><b>No afirma umbrales de calidad.</b> Congelar hoy un "mínimo aceptable" convertiría la vara en
 * un candado antes de tener nada con qué compararla: las cifras se imprimen y se leen. Lo que sí
 * afirma son las condiciones que harían la medición mentirosa: que el catálogo demo exista y que
 * ninguna consulta espere un título que no está en él.
 *
 * <p>Alcance: mide la capa de aplicación sobre el repositorio en memoria. Un defecto que sólo viva en
 * el SQL no aparecería aquí; para eso están los tests de contrato JPA, y las fases que usen
 * {@code FULLTEXT} tendrán que montar MySQL real (Testcontainers).
 */
class EvaluacionBusquedaTest {

    /** Hasta dónde mira un usuario antes de reformular: el tope de precisión y recall. */
    private static final int TOPE = 5;

    private static final Path INFORME = Path.of("target", "evaluacion-busqueda.txt");

    @TempDir
    Path fotos;

    @Test
    @DisplayName("Medir la búsqueda: precisión@5, recall@5 y MRR sobre el catálogo demo")
    void medirLaBusquedaActual() throws Exception {
        Escenario e = new Escenario();
        sembrar(e);

        Set<String> disponibles = new LinkedHashSet<>(
                e.publicacionService.buscar(BuscarQuery.sinFiltros()).stream().map(Publicacion::getTitulo).toList());
        List<Caso> casos = leerCasos();

        assertFalse(disponibles.isEmpty(), "el catálogo demo quedó vacío: la medición no significaría nada");
        List<String> desconocidos = casos.stream().flatMap(caso -> caso.esperados().stream())
                .filter(titulo -> !disponibles.contains(titulo)).distinct().toList();
        assertTrue(desconocidos.isEmpty(),
                "el CSV espera títulos que no están en el catálogo demo (¿cambió el seed?): " + desconocidos);

        StringBuilder informe = new StringBuilder("Evaluación de la búsqueda — catálogo demo: "
                + disponibles.size() + " publicaciones disponibles, " + casos.size() + " consultas\n\n");

        double sumaPrecision = 0;
        double sumaRecall = 0;
        double sumaMrr = 0;
        int conEsperados = 0;
        int negativas = 0;
        int negativasAcertadas = 0;

        for (Caso caso : casos) {
            List<String> devueltos = e.publicacionService
                    .buscar(new BuscarQuery(caso.consulta(), null, null, null, null))
                    .stream().map(Publicacion::getTitulo).toList();

            if (caso.esperados().isEmpty()) {
                negativas++;
                boolean vacio = devueltos.isEmpty();
                if (vacio) negativasAcertadas++;
                informe.append(vacio
                        ? String.format("OK     %-28s no debía devolver nada%n", caso.consulta())
                        : String.format("FALLA  %-28s no debía devolver nada -> %s%n", caso.consulta(), devueltos));
                continue;
            }

            List<String> top = devueltos.stream().limit(TOPE).toList();
            long aciertos = top.stream().filter(caso.esperados()::contains).count();
            int posicion = primeraPosicionRelevante(top, caso.esperados());

            double precision = top.isEmpty() ? 0 : (double) aciertos / top.size();
            double recall = (double) aciertos / caso.esperados().size();
            double mrr = posicion > 0 ? 1.0 / posicion : 0;

            sumaPrecision += precision;
            sumaRecall += recall;
            sumaMrr += mrr;
            conEsperados++;

            informe.append(String.format("%s  %-28s p@5=%.2f r@5=%.2f mrr=%.2f  devolvió: %s%n",
                    aciertos == caso.esperados().size() ? "OK   " : "FALLA", caso.consulta(),
                    precision, recall, mrr, devueltos.isEmpty() ? "(vacío)" : devueltos));
            if (aciertos < caso.esperados().size()) {
                informe.append(String.format("       %-28s esperaba: %s%n", "", caso.esperados()));
            }
        }

        informe.append(String.format("%nConsultas con resultado esperado: %d", conEsperados));
        if (conEsperados > 0) {
            informe.append(String.format(
                    "%n  precisión@5 = %.2f%n  recall@5    = %.2f%n  MRR         = %.2f",
                    sumaPrecision / conEsperados, sumaRecall / conEsperados, sumaMrr / conEsperados));
        }
        informe.append(String.format("%nConsultas que no debían devolver nada: %d/%d acertadas%n",
                negativasAcertadas, negativas));

        System.out.println();
        System.out.println(informe);
        guardarInforme(informe.toString());
    }

    private void sembrar(Escenario e) throws Exception {
        Set<String> perfilesGuardados = new HashSet<>();
        PerfilRepository perfiles = mock(PerfilRepository.class);
        when(perfiles.existsById(anyString())).thenAnswer(inv -> perfilesGuardados.contains(inv.getArgument(0)));
        when(perfiles.save(any(Perfil.class))).thenAnswer(inv -> {
            Perfil perfil = inv.getArgument(0);
            perfilesGuardados.add(perfil.getUsuario());
            return perfil;
        });
        new DatosDemoSeeder(e.categoriaService, e.categorias, e.publicaciones, perfiles,
                new AlmacenFotosLocal(fotos.toString()), e.reloj).run(null);
        // El seed escribe por el repositorio y no por el caso de uso, así que no pasa por el índice:
        // se reconstruye aquí, igual que hace el arranque real de la aplicación.
        e.buscador.reindexar(e.publicaciones.buscar(
                new FiltroPublicacion(null, null, null, null, null, null, null, null)));
    }

    private static int primeraPosicionRelevante(List<String> devueltos, List<String> esperados) {
        for (int i = 0; i < devueltos.size(); i++) {
            if (esperados.contains(devueltos.get(i))) return i + 1;
        }
        return -1;
    }

    /** Cada línea con contenido es {@code consulta ; esperado | esperado}. */
    private static List<Caso> leerCasos() {
        try (InputStream entrada = EvaluacionBusquedaTest.class.getResourceAsStream("/busqueda/evaluacion.csv")) {
            assertNotNull(entrada, "falta el recurso busqueda/evaluacion.csv en src/test/resources");
            String contenido = new String(entrada.readAllBytes(), StandardCharsets.UTF_8);
            List<Caso> casos = new ArrayList<>();
            for (String linea : contenido.split("\\R")) {
                String limpia = linea.strip();
                if (limpia.isEmpty() || limpia.startsWith("#")) continue;
                String[] partes = limpia.split(";", 2);
                List<String> esperados = partes.length < 2 || partes[1].isBlank() ? List.of()
                        : Arrays.stream(partes[1].split("\\|")).map(String::strip).filter(s -> !s.isEmpty()).toList();
                casos.add(new Caso(partes[0].strip(), esperados));
            }
            return casos;
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    private static void guardarInforme(String informe) {
        try {
            Files.createDirectories(INFORME.getParent());
            Files.writeString(INFORME, informe, StandardCharsets.UTF_8);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    private record Caso(String consulta, List<String> esperados) { }
}
