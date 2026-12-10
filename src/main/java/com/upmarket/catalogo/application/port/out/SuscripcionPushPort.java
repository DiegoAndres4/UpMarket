package com.upmarket.catalogo.application.port.out;

import java.time.Instant;
import java.util.List;

/** Suscripciones Web Push guardadas en la base de datos. */
public interface SuscripcionPushPort {

    /** Guarda o actualiza la suscripción de {@code usuario} para ese navegador (endpoint único). */
    void guardar(String usuario, SuscripcionPush suscripcion, Instant cuando);

    /** Suscripciones vigentes de un usuario; vacío si nunca activó los avisos. */
    List<SuscripcionPush> listar(String usuario);

    /** Da de baja el navegador indicado para ese usuario. */
    void eliminar(String usuario, String endpoint);

    /** Marca si ese navegador tiene sesión iniciada; el aviso cambia de contenido según el caso. */
    void marcarSesion(String usuario, String endpoint, boolean conSesion);

    /** Da de baja un endpoint vencido (respuesta 404/410 del servicio de push). */
    void eliminarPorEndpoint(String endpoint);
}
