package com.upmarket.catalogo.domain.exception;

/** El hilo de mensajes pedido no existe. */
public class ConversacionNoEncontradaException extends NoEncontradoException {

    public ConversacionNoEncontradaException(long id) {
        super("No existe la conversación " + id);
    }
}
