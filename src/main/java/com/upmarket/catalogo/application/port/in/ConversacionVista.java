package com.upmarket.catalogo.application.port.in;

import java.time.Instant;

/**
 * Un hilo tal como se ve en la bandeja. {@code interlocutor} es el nombre visible de la otra persona,
 * no su usuario. El hilo es por pareja de personas, así que no se ata a ninguna publicación.
 */
public record ConversacionVista(long id, String interlocutor, String ultimoMensaje,
                                Instant ultimaVez, long sinLeer) {
}
