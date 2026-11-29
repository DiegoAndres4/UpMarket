package com.upmarket.catalogo.application.port.in;

import java.time.Instant;

/**
 * Un mensaje del hilo. No lleva el usuario del autor: {@code mio} basta para pintarlo y el usuario
 * (que suele ser el correo) no debe salir al otro participante.
 */
public record MensajeVista(long id, boolean mio, String cuerpo, Instant enviadoEn, boolean leido) {
}
