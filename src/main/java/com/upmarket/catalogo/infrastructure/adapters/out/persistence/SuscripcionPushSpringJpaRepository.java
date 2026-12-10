package com.upmarket.catalogo.infrastructure.adapters.out.persistence;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

interface SuscripcionPushSpringJpaRepository extends JpaRepository<SuscripcionPushJpaEntity, Long> {

    Optional<SuscripcionPushJpaEntity> findByEndpoint(String endpoint);

    Optional<SuscripcionPushJpaEntity> findByUsuarioAndEndpoint(String usuario, String endpoint);

    List<SuscripcionPushJpaEntity> findAllByUsuario(String usuario);

    void deleteByUsuarioAndEndpoint(String usuario, String endpoint);

    void deleteByEndpoint(String endpoint);
}
