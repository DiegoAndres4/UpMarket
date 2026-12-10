package com.upmarket.catalogo.application.service;

import com.upmarket.catalogo.application.port.in.PushUseCase;
import com.upmarket.catalogo.application.port.out.NotificadorPushPort;
import com.upmarket.catalogo.application.port.out.SuscripcionPush;
import com.upmarket.catalogo.application.port.out.SuscripcionPushPort;
import com.upmarket.catalogo.domain.exception.ValorInvalidoException;
import com.upmarket.catalogo.domain.model.Actor;
import java.net.URI;
import java.net.URISyntaxException;
import java.time.Clock;
import java.util.List;

/** Suscripciones push: valida lo que llega del navegador y lo guarda para el usuario del token. */
public class PushService implements PushUseCase {

    private static final int MAX_ENDPOINT = 512;
    private static final int MAX_CLAVE = 200;
    private static final int MAX_AUTH = 100;

    /** Solo servicios de push conocidos: evita usar el servidor para llamar a URLs arbitrarias. */
    private static final List<String> HOSTS_PERMITIDOS = List.of(
            "fcm.googleapis.com", "android.googleapis.com",
            "updates.push.services.mozilla.com", "push.services.mozilla.com",
            "web.push.apple.com");

    private final SuscripcionPushPort suscripciones;
    private final NotificadorPushPort notificador;
    private final String clavePublica;
    private final Clock reloj;

    public PushService(SuscripcionPushPort suscripciones, NotificadorPushPort notificador,
                       String clavePublica, Clock reloj) {
        this.suscripciones = suscripciones;
        this.notificador = notificador;
        this.clavePublica = clavePublica == null ? "" : clavePublica.trim();
        this.reloj = reloj;
    }

    /**
     * Sin las dos claves VAPID válidas el adaptador está apagado: no se anuncia una clave que el
     * navegador usaría para suscribirse a un push que nunca llegaría (y perdería el aviso local).
     */
    @Override
    public String clavePublica() {
        return notificador != null && notificador.activo() ? clavePublica : "";
    }

    @Override
    public void suscribir(Actor actor, SuscripcionPush suscripcion) {
        if (suscripcion == null) {
            throw new ValorInvalidoException("La suscripción push es obligatoria");
        }
        String endpoint = recortar(suscripcion.endpoint());
        String p256dh = recortar(suscripcion.p256dh());
        String auth = recortar(suscripcion.auth());
        if (endpoint.isEmpty() || endpoint.length() > MAX_ENDPOINT || !servicioConocido(endpoint)) {
            throw new ValorInvalidoException("El endpoint de la suscripción push no es válido");
        }
        if (p256dh.isEmpty() || p256dh.length() > MAX_CLAVE || auth.isEmpty() || auth.length() > MAX_AUTH) {
            throw new ValorInvalidoException("Las claves de la suscripción push no son válidas");
        }
        suscripciones.guardar(actor.username(), new SuscripcionPush(endpoint, p256dh, auth, true), reloj.instant());
    }

    /** HTTPS y un host de un servicio de push real (Chrome, Firefox, Safari, Edge). */
    private static boolean servicioConocido(String endpoint) {
        try {
            URI uri = new URI(endpoint);
            String host = uri.getHost();
            if (!"https".equalsIgnoreCase(uri.getScheme()) || host == null) {
                return false;
            }
            return HOSTS_PERMITIDOS.contains(host)
                    || host.endsWith(".notify.windows.com")
                    || host.endsWith(".push.apple.com")
                    || host.endsWith(".services.mozilla.com");
        } catch (URISyntaxException e) {
            return false;
        }
    }

    @Override
    public void desuscribir(Actor actor, String endpoint) {
        String limpio = recortar(endpoint);
        if (!limpio.isEmpty()) {
            suscripciones.eliminar(actor.username(), limpio);
        }
    }

    @Override
    public void marcarSesion(Actor actor, String endpoint, boolean conSesion) {
        String limpio = recortar(endpoint);
        if (!limpio.isEmpty()) {
            suscripciones.marcarSesion(actor.username(), limpio, conSesion);
        }
    }

    private static String recortar(String valor) {
        return valor == null ? "" : valor.trim();
    }
}
