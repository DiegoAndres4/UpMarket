package com.upmarket.catalogo.infrastructure.adapters.out.persistence;

import org.springframework.data.jpa.repository.JpaRepository;

interface PresenciaSpringJpaRepository extends JpaRepository<PresenciaJpaEntity, String> {
}
