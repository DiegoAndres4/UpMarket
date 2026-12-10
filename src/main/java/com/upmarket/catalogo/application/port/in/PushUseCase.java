package com.upmarket.catalogo.application.port.in;

import com.upmarket.catalogo.application.port.out.SuscripcionPush;
import com.upmarket.catalogo.domain.model.Actor;

/** Alta y baja de las suscripciones Web Push del usuario autenticado. */
public interface PushUseCase {

    /** Clave pública VAPID que el navegador necesita para suscribirse; vacía si el push está apagado. */
    String clavePublica();

    /** Registra este navegador para que reciba avisos de mensajes nuevos. */
    void suscribir(Actor actor, SuscripcionPush suscripcion);

    /** Da de baja este navegador (al desactivar los avisos). */
    void desuscribir(Actor actor, String endpoint);

    /** Marca si este navegador sigue con sesión: sin sesión el aviso llega sin contenido. */
    void marcarSesion(Actor actor, String endpoint, boolean conSesion);
}
