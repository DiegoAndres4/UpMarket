package com.upmarket.catalogo.application.port.in;

import java.time.Instant;

/**
 * Un mensaje del hilo. No lleva el usuario del autor: {@code mio} basta para pintarlo y el usuario
 * (que suele ser el correo) no debe salir al otro participante. {@code adjunto} es la URL de la
 * imagen o cadena vacía si el mensaje es solo texto.
 */
public record MensajeVista(long id, boolean mio, String cuerpo, String adjunto, Instant enviadoEn,
                           boolean leido) {
}
