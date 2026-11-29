package com.upmarket.catalogo.application.port.out;

/**
 * Una publicación que el índice considera candidata, con el puntaje que le dio. El puntaje sólo sirve
 * para ordenar entre candidatas: no autoriza nada y no dice si la publicación puede verse.
 */
public record CoincidenciaBusqueda(long id, float puntaje) {
}
