package com.upmarket.catalogo.infrastructure.adapters.out.persistence;

import com.upmarket.catalogo.application.port.out.PresenciaPort;
import java.time.Instant;
import java.util.Collection;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

/** Presencia en MySQL: una fila por usuario con su último latido. */
@Repository
public class PresenciaJpaAdapter implements PresenciaPort {

    private final PresenciaSpringJpaRepository jpa;

    public PresenciaJpaAdapter(PresenciaSpringJpaRepository jpa) {
        this.jpa = jpa;
    }

    /**
     * El primer latido inserta la fila y los siguientes solo mueven la marca. Se sincroniza como el
     * registro de interesados: dos pestañas del mismo usuario no deben chocar al crear la fila.
     */
    @Override
    @Transactional
    public synchronized void marcar(String usuario, Instant instante) {
        PresenciaJpaEntity presencia = jpa.findById(usuario)
                .orElseGet(() -> new PresenciaJpaEntity(usuario, instante));
        presencia.marcar(instante);
        jpa.save(presencia);
    }

    @Override
    @Transactional(readOnly = true)
    public Map<String, Instant> ultimasConexiones(Collection<String> usuarios) {
        if (usuarios.isEmpty()) {
            return Map.of();
        }
        return jpa.findAllById(usuarios).stream()
                .collect(Collectors.toMap(PresenciaJpaEntity::getUsuario, PresenciaJpaEntity::getUltimaConexion));
    }
}
