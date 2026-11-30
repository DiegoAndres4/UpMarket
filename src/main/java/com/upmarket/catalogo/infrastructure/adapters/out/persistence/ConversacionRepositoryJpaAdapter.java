package com.upmarket.catalogo.infrastructure.adapters.out.persistence;

import com.upmarket.catalogo.application.port.out.ConversacionRepositoryPort;
import com.upmarket.catalogo.domain.exception.ConversacionNoEncontradaException;
import com.upmarket.catalogo.domain.model.Conversacion;
import java.util.List;
import java.util.Optional;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

@Repository
public class ConversacionRepositoryJpaAdapter implements ConversacionRepositoryPort {

    private final ConversacionSpringJpaRepository jpa;

    public ConversacionRepositoryJpaAdapter(ConversacionSpringJpaRepository jpa) {
        this.jpa = jpa;
    }

    @Override
    @Transactional
    public Conversacion guardar(Conversacion conversacion) {
        if (conversacion.id() == null) {
            return jpa.save(new ConversacionJpaEntity(conversacion)).aDominio();
        }
        ConversacionJpaEntity entidad = jpa.findById(conversacion.id())
                .orElseThrow(() -> new ConversacionNoEncontradaException(conversacion.id()));
        entidad.actualizar(conversacion);
        return jpa.save(entidad).aDominio();
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<Conversacion> buscar(long id) {
        return jpa.findById(id).map(ConversacionJpaEntity::aDominio);
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<Conversacion> buscarPorPar(String uno, String otro) {
        return jpa.buscarPorPar(uno, otro).stream().findFirst()
                .map(ConversacionJpaEntity::aDominio);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Conversacion> listarConMensajes(String usuario) {
        return jpa.listarConMensajes(usuario).stream().map(ConversacionJpaEntity::aDominio).toList();
    }
}
