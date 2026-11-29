package com.upmarket.catalogo.application.port.in;

import java.time.Instant;

/**
 * Un hilo tal como se ve en la bandeja. {@code interlocutor} es el nombre visible de la otra persona,
 * no su usuario.
 */
public record ConversacionVista(long id, long publicacionId, String tituloPublicacion, String interlocutor,
                                String ultimoMensaje, Instant ultimaVez, long sinLeer) {
}
