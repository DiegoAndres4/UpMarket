package com.upmarket.catalogo.application.port.in;

import com.upmarket.catalogo.application.port.in.command.EnviarMensajeCommand;
import com.upmarket.catalogo.domain.model.Actor;
import java.util.List;

/**
 * Chat interno entre el comprador interesado en una publicación y su vendedor. Toda conversación
 * cuelga de un aviso: sin publicación no hay hilo.
 */
public interface ChatUseCase {

    /** El comprador pide el contacto y abre el hilo. Registra el interés, igual que «Contactar al vendedor». */
    ConversacionVista abrir(Actor actor, long publicacionId);

    /** El vendedor escribe a alguien que ya mostró interés; se nombra la solicitud, nunca el usuario. */
    ConversacionVista abrirCon(Actor actor, long publicacionId, long interesId);

    /** Hilos con mensajes, el más reciente primero. */
    List<ConversacionVista> bandeja(Actor actor);

    /** Mensajes del hilo posteriores a {@code despuesDeId}; es lo que pide el sondeo de la interfaz. */
    List<MensajeVista> mensajes(Actor actor, long conversacionId, long despuesDeId);

    MensajeVista enviar(Actor actor, long conversacionId, EnviarMensajeCommand comando);

    /** Marca como leídos los mensajes del otro participante y devuelve cuántos cambiaron. */
    int marcarLeido(Actor actor, long conversacionId);

    /** Total pendiente en todos los hilos de la persona. */
    long sinLeer(Actor actor);
}
