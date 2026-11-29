package com.upmarket.catalogo.infrastructure.adapters.out.persistence;

import java.time.Instant;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface MensajeSpringJpaRepository extends JpaRepository<MensajeJpaEntity, Long> {

    List<MensajeJpaEntity> findByConversacionIdOrderByIdAsc(long conversacionId);

    List<MensajeJpaEntity> findByConversacionIdAndIdGreaterThanOrderByIdAsc(long conversacionId, long despuesDeId);

    long countByConversacionIdAndLeidoEnIsNullAndAutorNot(long conversacionId, String lector);

    /** Pendientes en todos los hilos de la persona, para el contador de la cabecera. */
    @Query("""
            select count(m) from MensajeJpaEntity m
            where m.leidoEn is null and m.autor <> :usuario
              and exists (select c.id from ConversacionJpaEntity c
                          where c.id = m.conversacionId
                            and (c.comprador = :usuario or c.vendedor = :usuario))
            """)
    long contarSinLeerDe(@Param("usuario") String usuario);

    @Modifying(clearAutomatically = true)
    @Query("""
            update MensajeJpaEntity m set m.leidoEn = :cuando
            where m.conversacionId = :conversacionId and m.autor <> :lector and m.leidoEn is null
            """)
    int marcarLeidos(@Param("conversacionId") long conversacionId, @Param("lector") String lector,
                     @Param("cuando") Instant cuando);

    void deleteByConversacionId(long conversacionId);
}
