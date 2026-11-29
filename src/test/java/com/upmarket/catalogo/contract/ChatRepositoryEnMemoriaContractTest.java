package com.upmarket.catalogo.contract;

import com.upmarket.catalogo.application.port.out.ConversacionRepositoryPort;
import com.upmarket.catalogo.application.port.out.MensajeRepositoryPort;
import com.upmarket.catalogo.testsupport.ConversacionRepositoryEnMemoria;
import com.upmarket.catalogo.testsupport.MensajeRepositoryEnMemoria;

class ChatRepositoryEnMemoriaContractTest extends ChatRepositoryContractTest {

    private final ConversacionRepositoryEnMemoria conversaciones = new ConversacionRepositoryEnMemoria();
    private final MensajeRepositoryEnMemoria mensajes = new MensajeRepositoryEnMemoria(conversaciones);

    @Override
    protected ConversacionRepositoryPort conversaciones() {
        return conversaciones;
    }

    @Override
    protected MensajeRepositoryPort mensajes() {
        return mensajes;
    }

    @Override
    protected long publicacionId() {
        return 1;
    }
}
