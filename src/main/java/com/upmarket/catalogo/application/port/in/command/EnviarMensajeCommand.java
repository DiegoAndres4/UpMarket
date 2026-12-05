package com.upmarket.catalogo.application.port.in.command;

/**
 * Texto y, opcionalmente, la URL de una imagen ya subida. El largo, el contenido vacío y la forma
 * del adjunto los valida {@code Mensaje}; la propiedad de la foto la valida el servicio.
 */
public record EnviarMensajeCommand(String cuerpo, String adjunto) {

    /** Mensaje de solo texto: el caso de antes de los adjuntos. */
    public EnviarMensajeCommand(String cuerpo) {
        this(cuerpo, null);
    }
}
