package com.upmarket.catalogo.infrastructure.adapters.out.persistence;

import com.upmarket.catalogo.application.port.out.ConversacionRepositoryPort;
import com.upmarket.catalogo.application.port.out.MensajeRepositoryPort;
import com.upmarket.catalogo.application.port.out.PublicacionRepositoryPort;
import com.upmarket.catalogo.contract.ChatRepositoryContractTest;
import com.upmarket.catalogo.testsupport.Datos;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.context.annotation.Import;

@DataJpaTest
@Import({ConversacionRepositoryJpaAdapter.class, MensajeRepositoryJpaAdapter.class,
        PublicacionRepositoryJpaAdapter.class})
class ChatRepositoryJpaContractTest extends ChatRepositoryContractTest {

    @Autowired
    private ConversacionRepositoryPort conversaciones;

    @Autowired
    private MensajeRepositoryPort mensajes;

    @Autowired
    private PublicacionRepositoryPort publicaciones;

    @Autowired
    private MensajeSpringJpaRepository jpaMensajes;

    @Autowired
    private ConversacionSpringJpaRepository jpaConversaciones;

    @Autowired
    private PublicacionSpringJpaRepository jpaPublicaciones;

    private long publicacion;

    @BeforeEach
    void preparar() {
        jpaMensajes.deleteAll();
        jpaConversaciones.deleteAll();
        jpaPublicaciones.deleteAll();
        publicacion = publicaciones.guardar(Datos.publicacion()).getId();
    }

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
        return publicacion;
    }
}
