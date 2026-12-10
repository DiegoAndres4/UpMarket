package com.upmarket.catalogo.application.port.out;

/**
 * Envía al destinatario el aviso de un mensaje nuevo. La implementación no debe bloquear ni lanzar:
 * un fallo de las notificaciones del sistema no puede romper el envío del mensaje.
 */
public interface NotificadorPushPort {

    /** Verdadero si hay claves VAPID válidas y el envío de avisos del sistema está operativo. */
    boolean activo();

    /** Anuncia a {@code destino} que {@link MensajePush#autor()} le escribió. */
    void notificarMensaje(String destino, MensajePush mensaje);
}
