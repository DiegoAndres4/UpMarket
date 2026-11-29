package com.upmarket.catalogo.application.port.out;

import com.upmarket.catalogo.domain.model.Publicacion;
import java.util.List;

/**
 * Índice de búsqueda de publicaciones. Es un <b>derivado</b> de la base de datos: sólo decide qué
 * publicaciones se parecen a lo que se escribió y en qué orden, nunca quién puede verlas. Devolver un
 * identificador aquí no autoriza nada: el caso de uso lo revalida contra el repositorio.
 */
public interface BuscadorPublicacionPort {

    /** Añade o reemplaza una publicación en el índice. */
    void indexar(Publicacion publicacion);

    /** Retira una publicación del índice; no falla si no estaba. */
    void retirar(long id);

    /**
     * Publicaciones que coinciden, de la más relevante a la menos, como máximo {@code limite}. Cada una
     * llega con su puntaje para que el caso de uso pueda desempatar. Una consulta sin palabras
     * significativas devuelve una lista vacía.
     */
    List<CoincidenciaBusqueda> buscar(String consulta, int limite);

    /**
     * Reconstruye el índice completo desde la fuente de verdad. Es la red de seguridad: si el índice
     * quedó viejo, esto lo devuelve a la realidad sin depender de que cada escritura se haya indexado.
     */
    void reindexar(List<Publicacion> publicaciones);
}
