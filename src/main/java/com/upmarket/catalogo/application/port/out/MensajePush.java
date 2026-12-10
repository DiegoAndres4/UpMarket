package com.upmarket.catalogo.application.port.out;

import java.time.Instant;

/** Mensaje nuevo que se anuncia al destinatario por Web Push. */
public record MensajePush(String autor, String cuerpo, long conversacionId, Instant enviadoEn) {
}
