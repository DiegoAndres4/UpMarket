package com.upmarket.catalogo.application.port.out;

import com.upmarket.catalogo.domain.model.EstadoArticulo;
import com.upmarket.catalogo.domain.model.EstadoPago;
import com.upmarket.catalogo.domain.model.EstadoPublicacion;
import java.math.BigDecimal;
import java.util.List;

/**
 * Restricciones de una consulta de publicaciones.
 *
 * <p>{@code texto} es una subcadena literal sobre el texto de búsqueda y {@code ids} una lista de
 * identificadores: son dos formas alternativas de acotar el conjunto, y la búsqueda por relevancia usa
 * la segunda porque el índice ya decidió qué coincide. El resto de campos filtra en la base de datos.
 *
 * <p>{@code ids} vacío significa «sin restricción por identificador», no «ninguno».
 */
public record FiltroPublicacion(
        String texto,
        String categoria,
        BigDecimal precioMin,
        BigDecimal precioMax,
        EstadoArticulo estadoArticulo,
        EstadoPublicacion estado,
        String vendedor,
        EstadoPago estadoPago,
        List<Long> ids) {

    public FiltroPublicacion {
        ids = ids == null ? List.of() : List.copyOf(ids);
    }

    /** Atajo para quien no filtra por identificadores, que es la mayoría de las llamadas. */
    public FiltroPublicacion(String texto, String categoria, BigDecimal precioMin, BigDecimal precioMax,
                             EstadoArticulo estadoArticulo, EstadoPublicacion estado, String vendedor,
                             EstadoPago estadoPago) {
        this(texto, categoria, precioMin, precioMax, estadoArticulo, estado, vendedor, estadoPago, List.of());
    }
}
