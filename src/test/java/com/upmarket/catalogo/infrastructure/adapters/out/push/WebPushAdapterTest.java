package com.upmarket.catalogo.infrastructure.adapters.out.push;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.upmarket.catalogo.application.port.out.MensajePush;
import com.upmarket.catalogo.testsupport.SuscripcionPushEnMemoria;
import java.time.Instant;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class WebPushAdapterTest {

    @Test
    @DisplayName("Sin claves VAPID el adaptador queda apagado y no rompe al avisar")
    void sinClavesNoHaceNada() {
        WebPushAdapter adaptador = new WebPushAdapter(new SuscripcionPushEnMemoria(), "", "", "mailto:x@y.co");

        assertFalse(adaptador.activo());
        assertDoesNotThrow(() -> adaptador.notificarMensaje("ana",
                new MensajePush("maria", "Hola", 1, Instant.now())));
        adaptador.cerrar();
    }

    @Test
    @DisplayName("Con claves inválidas no se levanta el servicio y la app sigue funcionando")
    void clavesInvalidasNoRompen() {
        WebPushAdapter adaptador = new WebPushAdapter(new SuscripcionPushEnMemoria(),
                "no-es-una-clave", "tampoco", "mailto:x@y.co");

        assertFalse(adaptador.activo());
        adaptador.cerrar();
    }

    @Test
    @DisplayName("Sin sesión el aviso es genérico y no lleva el nombre ni el mensaje")
    void avisoSinSesionNoExponeContenido() {
        MensajePush mensaje = new MensajePush("Maria", "Te vendo la calculadora", 7, Instant.now());

        String conSesion = WebPushAdapter.carga(mensaje, true);
        String sinSesion = WebPushAdapter.carga(mensaje, false);

        assertTrue(conSesion.contains("Maria"));
        assertTrue(conSesion.contains("Te vendo la calculadora"));
        assertTrue(sinSesion.contains("Tienes mensajes nuevos"));
        assertFalse(sinSesion.contains("Maria"));
        assertFalse(sinSesion.contains("Te vendo la calculadora"));
        assertTrue(sinSesion.contains("\"sinSesion\":true"));
    }
}
