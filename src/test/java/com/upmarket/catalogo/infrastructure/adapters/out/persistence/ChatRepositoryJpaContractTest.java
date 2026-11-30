package com.upmarket.catalogo.infrastructure.adapters.out.persistence;

import com.upmarket.catalogo.application.port.out.ConversacionRepositoryPort;
import com.upmarket.catalogo.application.port.out.MensajeRepositoryPort;
import com.upmarket.catalogo.contract.ChatRepositoryContractTest;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.context.annotation.Import;

@DataJpaTest
@Import({ConversacionRepositoryJpaAdapter.class, MensajeRepositoryJpaAdapter.class})
class ChatRepositoryJpaContractTest extends ChatRepositoryContractTest {

    @Autowired
    private ConversacionRepositoryPort conversaciones;

    @Autowired
    private MensajeRepositoryPort mensajes;

    @Autowired
    private MensajeSpringJpaRepository jpaMensajes;

    @Autowired
    private ConversacionSpringJpaRepository jpaConversaciones;

    @BeforeEach
    void preparar() {
        jpaMensajes.deleteAll();
        jpaConversaciones.deleteAll();
    }

    @Override
    protected ConversacionRepositoryPort conversaciones() {
        return conversaciones;
    }

    @Override
    protected MensajeRepositoryPort mensajes() {
        return mensajes;
    }
}
