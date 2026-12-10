package com.upmarket.catalogo.application.port.out;

/** Suscripción Web Push de un navegador/dispositivo concreto. */
public record SuscripcionPush(String endpoint, String p256dh, String auth, boolean conSesion) {
}
