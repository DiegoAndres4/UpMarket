package com.upmarket.catalogo.infrastructure.adapters.out.persistence;

import com.upmarket.catalogo.application.port.out.MensajeRepositoryPort;
import com.upmarket.catalogo.domain.model.Mensaje;
import java.time.Instant;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

@Repository
public class MensajeRepositoryJpaAdapter implements MensajeRepositoryPort {

    private final MensajeSpringJpaRepository jpa;

    public MensajeRepositoryJpaAdapter(MensajeSpringJpaRepository jpa) {
        this.jpa = jpa;
    }

    @Override
    @Transactional
    public Mensaje guardar(Mensaje mensaje) {
        if (mensaje.id() == null) {
            return jpa.save(new MensajeJpaEntity(mensaje)).aDominio();
        }
        MensajeJpaEntity entidad = jpa.findById(mensaje.id()).orElseThrow();
        entidad.marcarLeido(mensaje.leidoEn());
        return jpa.save(entidad).aDominio();
    }

    @Override
    @Transactional(readOnly = true)
    public List<Mensaje> listar(long conversacionId) {
        return jpa.findByConversacionIdOrderByIdAsc(conversacionId).stream()
                .map(MensajeJpaEntity::aDominio)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<Mensaje> listarDesde(long conversacionId, long despuesDeId) {
        return jpa.findByConversacionIdAndIdGreaterThanOrderByIdAsc(conversacionId, despuesDeId).stream()
                .map(MensajeJpaEntity::aDominio)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public long contarSinLeer(long conversacionId, String lector) {
        return jpa.countByConversacionIdAndLeidoEnIsNullAndAutorNot(conversacionId, lector);
    }

    @Override
    @Transactional(readOnly = true)
    public long contarSinLeerDe(String usuario) {
        return jpa.contarSinLeerDe(usuario);
    }

    @Override
    @Transactional(readOnly = true)
    public Map<Long, Mensaje> ultimosDe(Collection<Long> conversacionIds) {
        if (conversacionIds.isEmpty()) {
            return Map.of();
        }
        Map<Long, Mensaje> ultimos = new HashMap<>();
        for (MensajeJpaEntity entidad : jpa.ultimosDe(conversacionIds)) {
            ultimos.put(entidad.getConversacionId(), entidad.aDominio());
        }
        return ultimos;
    }

    @Override
    @Transactional(readOnly = true)
    public Map<Long, Long> contarSinLeerPorHilo(Collection<Long> conversacionIds, String lector) {
        if (conversacionIds.isEmpty()) {
            return Map.of();
        }
        Map<Long, Long> pendientes = new HashMap<>();
        for (Object[] fila : jpa.contarSinLeerPorHilo(conversacionIds, lector)) {
            pendientes.put((Long) fila[0], ((Number) fila[1]).longValue());
        }
        return pendientes;
    }

    @Override
    @Transactional
    public int marcarLeidos(long conversacionId, String lector, Instant cuando) {
        return jpa.marcarLeidos(conversacionId, lector, cuando);
    }

    @Override
    @Transactional
    public void eliminarPorConversacion(long conversacionId) {
        jpa.deleteByConversacionId(conversacionId);
    }
}
