package com.upmarket.catalogo.infrastructure.adapters.out.push;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.upmarket.catalogo.application.port.out.MensajePush;
import com.upmarket.catalogo.application.port.out.NotificadorPushPort;
import com.upmarket.catalogo.application.port.out.SuscripcionPush;
import com.upmarket.catalogo.application.port.out.SuscripcionPushPort;
import jakarta.annotation.PreDestroy;
import java.security.Security;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import nl.martijndwars.webpush.Encoding;
import org.apache.http.HttpResponse;
import org.apache.http.util.EntityUtils;
import org.bouncycastle.jce.provider.BouncyCastleProvider;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Envía los avisos del chat con Web Push (VAPID). El envío corre en un hilo aparte: el mensaje se
 * guarda y se responde enseguida aunque el servicio de push esté lento o caído. Sin claves
 * configuradas el adaptador queda apagado y la aplicación sigue funcionando igual.
 */
public class WebPushAdapter implements NotificadorPushPort {

    private static final Logger log = LoggerFactory.getLogger(WebPushAdapter.class);
    private static final ObjectMapper JSON = new ObjectMapper();

    private final SuscripcionPushPort suscripciones;
    private final nl.martijndwars.webpush.PushService servicio;
    private final ExecutorService ejecutor = Executors.newFixedThreadPool(2, tarea -> {
        Thread hilo = new Thread(tarea, "push-chat");
        hilo.setDaemon(true);
        return hilo;
    });

    public WebPushAdapter(SuscripcionPushPort suscripciones, String clavePublica, String clavePrivada,
                          String asunto) {
        this.suscripciones = suscripciones;
        this.servicio = construir(clavePublica, clavePrivada, asunto);
    }

    private static nl.martijndwars.webpush.PushService construir(String publica, String privada, String asunto) {
        boolean configurado = publica != null && !publica.isBlank() && privada != null && !privada.isBlank();
        if (!configurado) {
            log.info("Notificaciones push apagadas: faltan WEB_PUSH_PUBLIC_KEY y WEB_PUSH_PRIVATE_KEY");
            return null;
        }
        try {
            if (Security.getProvider(BouncyCastleProvider.PROVIDER_NAME) == null) {
                Security.addProvider(new BouncyCastleProvider());
            }
            String sujeto = asunto == null || asunto.isBlank() ? "mailto:soporte@upmarket.local" : asunto.trim();
            return new nl.martijndwars.webpush.PushService(publica.trim(), privada.trim(), sujeto);
        } catch (Exception e) {
            log.warn("No se pudieron inicializar las notificaciones push; se desactivan", e);
            return null;
        }
    }

    /** Verdadero si hay claves VAPID válidas y se pueden enviar avisos del sistema. */
    public boolean activo() {
        return servicio != null;
    }

    @Override
    public void notificarMensaje(String destino, MensajePush mensaje) {
        if (servicio == null || destino == null || destino.isBlank() || mensaje == null) {
            return;
        }
        ejecutor.submit(() -> enviar(destino, mensaje));
    }

    private void enviar(String destino, MensajePush mensaje) {
        List<SuscripcionPush> destinoSuscripciones;
        try {
            destinoSuscripciones = suscripciones.listar(destino);
        } catch (Exception e) {
            log.warn("No se pudieron leer las suscripciones push de {}", destino, e);
            return;
        }
        if (destinoSuscripciones.isEmpty()) {
            return;
        }
        for (SuscripcionPush suscripcion : destinoSuscripciones) {
            try {
                String carga = carga(mensaje, suscripcion.conSesion());
                nl.martijndwars.webpush.Notification notificacion = new nl.martijndwars.webpush.Notification(
                        suscripcion.endpoint(), suscripcion.p256dh(), suscripcion.auth(), carga);
                HttpResponse respuesta = servicio.send(notificacion, Encoding.AES128GCM);
                int estado = respuesta.getStatusLine().getStatusCode();
                if (estado == 404 || estado == 410) {
                    // El navegador ya no existe: se limpia para no reintentar en cada mensaje.
                    suscripciones.eliminarPorEndpoint(suscripcion.endpoint());
                } else if (estado < 200 || estado >= 300) {
                    String detalle = respuesta.getEntity() != null ? EntityUtils.toString(respuesta.getEntity()) : "";
                    log.warn("El servicio de push respondió {} al aviso de {}: {}", estado, destino, detalle);
                }
            } catch (Exception e) {
                // Un dispositivo caído no puede afectar a los demás ni al envío del mensaje.
                log.debug("Fallo al enviar push a un dispositivo de {}", destino, e);
            }
        }
    }

    /**
     * Con sesión llegará el autor y el texto; sin sesión, un aviso genérico que no expone la
     * conversación a quien use el navegador después de cerrar sesión. El identificador del hilo no
     * se muestra en la notificación, así que se mantiene para abrirla directo si hay sesión.
     */
    static String carga(MensajePush mensaje, boolean conSesion) {
        Map<String, Object> datos = new LinkedHashMap<>();
        if (conSesion) {
            datos.put("titulo", mensaje.autor());
            datos.put("cuerpo", recortar(mensaje.cuerpo(), 180));
        } else {
            datos.put("titulo", "UPMarket");
            datos.put("cuerpo", "Tienes mensajes nuevos");
            datos.put("sinSesion", true);
        }
        datos.put("conversacionId", mensaje.conversacionId());
        try {
            return JSON.writeValueAsString(datos);
        } catch (Exception e) {
            throw new IllegalStateException("No se pudo armar el aviso push", e);
        }
    }

    /** El push tiene un límite de tamaño: se envía un resumen y el mensaje completo queda en el hilo. */
    private static String recortar(String texto, int maximo) {
        if (texto == null) {
            return "";
        }
        if (texto.codePointCount(0, texto.length()) <= maximo) {
            return texto;
        }
        int corte = texto.offsetByCodePoints(0, maximo - 1);
        return texto.substring(0, corte) + "…";
    }

    @PreDestroy
    public void cerrar() {
        ejecutor.shutdownNow();
    }
}
