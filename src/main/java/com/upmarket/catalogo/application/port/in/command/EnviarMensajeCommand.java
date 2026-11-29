package com.upmarket.catalogo.application.port.in.command;

/** Texto de un mensaje nuevo. El largo y el contenido vacío los valida {@code Mensaje}. */
public record EnviarMensajeCommand(String cuerpo) {
}
