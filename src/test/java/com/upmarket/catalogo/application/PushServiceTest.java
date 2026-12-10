package com.upmarket.catalogo.application;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.upmarket.catalogo.application.port.out.SuscripcionPush;
import com.upmarket.catalogo.application.service.PushService;
import com.upmarket.catalogo.domain.exception.ValorInvalidoException;
import com.upmarket.catalogo.domain.model.Actor;
import com.upmarket.catalogo.testsupport.Datos;
import com.upmarket.catalogo.testsupport.NotificadorPushEnMemoria;
import com.upmarket.catalogo.testsupport.SuscripcionPushEnMemoria;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class PushServiceTest {

    private final Actor ana = Datos.estudiante("ana");
    private final SuscripcionPushEnMemoria suscripciones = new SuscripcionPushEnMemoria();
    private final NotificadorPushEnMemoria notificador = new NotificadorPushEnMemoria();
    private final PushService servicio = new PushService(suscripciones, notificador, "  clave-publica  ",
            Datos.relojFijo());

    private SuscripcionPush valida() {
        return new SuscripcionPush("https://fcm.googleapis.com/fcm/send/abc",
                "BOtBVgsHVWXzwhDAoFE8P2IgQvabz", "IOScBh9LW5mJ", true);
    }

    @Test
    @DisplayName("La clave pública VAPID se entrega recortada")
    void clavePublica() {
        assertEquals("clave-publica", servicio.clavePublica());
    }

    @Test
    @DisplayName("Si el adaptador push está apagado no se anuncia la clave (no se pierde el aviso local)")
    void sinPushNoAnunciaClave() {
        notificador.disponible = false;

        assertEquals("", servicio.clavePublica());
    }

    @Test
    @DisplayName("Una suscripción válida queda guardada para el usuario del token")
    void suscribirGuarda() {
        servicio.suscribir(ana, valida());

        assertEquals(1, suscripciones.listar("ana").size());
        assertEquals(valida().endpoint(), suscripciones.listar("ana").get(0).endpoint());
    }

    @Test
    @DisplayName("Un endpoint que no es HTTPS o sin claves se rechaza")
    void suscribirValida() {
        assertThrows(ValorInvalidoException.class,
                () -> servicio.suscribir(ana, new SuscripcionPush("http://fcm.googleapis.com/push", "p256dh", "auth", true)));
        assertThrows(ValorInvalidoException.class,
                () -> servicio.suscribir(ana, new SuscripcionPush("https://servicio-desconocido.example/push",
                        "p256dh", "auth", true)));
        assertThrows(ValorInvalidoException.class,
                () -> servicio.suscribir(ana, new SuscripcionPush("https://fcm.googleapis.com/push", "", "auth", true)));
        assertThrows(ValorInvalidoException.class,
                () -> servicio.suscribir(ana, null));
    }

    @Test
    @DisplayName("Al cerrar sesión la suscripción se conserva y se marca sin sesión")
    void sesionSeMarca() {
        servicio.suscribir(ana, valida());

        servicio.marcarSesion(ana, valida().endpoint(), false);

        assertEquals(1, suscripciones.listar("ana").size());
        assertFalse(suscripciones.listar("ana").get(0).conSesion());
    }

    @Test
    @DisplayName("Cerrar sesión da de baja el navegador")
    void desuscribirElimina() {
        servicio.suscribir(ana, valida());

        servicio.desuscribir(ana, valida().endpoint());

        assertTrue(suscripciones.listar("ana").isEmpty());
    }
}
