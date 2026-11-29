package com.upmarket.catalogo.application.port.in;

import java.time.Instant;

/** Un mensaje del hilo. {@code mio} evita que la interfaz tenga que comparar usuarios. */
public record MensajeVista(long id, String autor, boolean mio, String cuerpo, Instant enviadoEn, boolean leido) {
}
