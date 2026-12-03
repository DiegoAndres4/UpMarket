package com.upmarket.catalogo.application.port.in;

import java.time.Instant;

/**
 * Un hilo tal como se ve en la bandeja. {@code interlocutor} es el nombre visible de la otra persona
 * y {@code interlocutorUsuario} su identificador (para enlazar a su perfil); la foto puede faltar.
 * El hilo es por pareja de personas, así que no se ata a ninguna publicación. {@code
 * interlocutorEnLinea} sale del último latido de presencia y {@code interlocutorUltimaConexion} es
 * nulo si esa persona nunca latió.
 */
public record ConversacionVista(long id, String interlocutorUsuario, String interlocutor,
                                String interlocutorFoto, String ultimoMensaje,
                                Instant ultimaVez, long sinLeer, boolean interlocutorEnLinea,
                                Instant interlocutorUltimaConexion) {
}
