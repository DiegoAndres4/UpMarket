package com.upmarket.catalogo.infrastructure.adapters.out.persistence;

import com.upmarket.catalogo.application.port.out.SuscripcionPush;
import com.upmarket.catalogo.application.port.out.SuscripcionPushPort;
import java.time.Instant;
import java.util.List;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

/** Suscripciones push en MySQL: una fila por navegador (endpoint único). */
@Repository
public class SuscripcionPushJpaAdapter implements SuscripcionPushPort {

    private final SuscripcionPushSpringJpaRepository jpa;

    public SuscripcionPushJpaAdapter(SuscripcionPushSpringJpaRepository jpa) {
        this.jpa = jpa;
    }

    @Override
    @Transactional
    public synchronized void guardar(String usuario, SuscripcionPush suscripcion, Instant cuando) {
        SuscripcionPushJpaEntity fila = jpa.findByEndpoint(suscripcion.endpoint())
                .orElseGet(() -> new SuscripcionPushJpaEntity(usuario, suscripcion.endpoint(),
                        suscripcion.p256dh(), suscripcion.auth(), cuando, suscripcion.conSesion()));
        fila.actualizar(usuario, suscripcion.p256dh(), suscripcion.auth(), cuando, suscripcion.conSesion());
        jpa.save(fila);
    }

    @Override
    @Transactional(readOnly = true)
    public List<SuscripcionPush> listar(String usuario) {
        return jpa.findAllByUsuario(usuario).stream()
                .map(fila -> new SuscripcionPush(fila.getEndpoint(), fila.getP256dh(), fila.getAuth(),
                        fila.isConSesion()))
                .toList();
    }

    @Override
    @Transactional
    public void eliminar(String usuario, String endpoint) {
        jpa.deleteByUsuarioAndEndpoint(usuario, endpoint);
    }

    @Override
    @Transactional
    public void marcarSesion(String usuario, String endpoint, boolean conSesion) {
        jpa.findByUsuarioAndEndpoint(usuario, endpoint).ifPresent(fila -> {
            fila.marcarSesion(conSesion);
            jpa.save(fila);
        });
    }

    @Override
    @Transactional
    public void eliminarPorEndpoint(String endpoint) {
        jpa.deleteByEndpoint(endpoint);
    }
}
