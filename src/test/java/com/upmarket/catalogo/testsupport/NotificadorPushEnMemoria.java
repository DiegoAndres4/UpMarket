package com.upmarket.catalogo.testsupport;

import com.upmarket.catalogo.application.port.out.MensajePush;
import com.upmarket.catalogo.application.port.out.NotificadorPushPort;
import java.util.ArrayList;
import java.util.List;

/** Doble del notificador push: guarda lo que se habría enviado al destinatario. */
public final class NotificadorPushEnMemoria implements NotificadorPushPort {

    public record Aviso(String destino, MensajePush mensaje) {
    }

    public final List<Aviso> avisos = new ArrayList<>();
    /** Se puede apagar para probar la configuración parcial de claves. */
    public boolean disponible = true;
    /** Se puede encender para probar que un aviso roto no afecta al mensaje. */
    public boolean fallar = false;

    @Override
    public boolean activo() {
        return disponible;
    }

    @Override
    public void notificarMensaje(String destino, MensajePush mensaje) {
        if (fallar) {
            throw new IllegalStateException("push caído");
        }
        avisos.add(new Aviso(destino, mensaje));
    }
}
