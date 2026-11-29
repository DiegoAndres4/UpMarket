package com.upmarket.catalogo.infrastructure.adapters.out.persistence;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface MensajeSpringJpaRepository extends JpaRepository<MensajeJpaEntity, Long> {

    List<MensajeJpaEntity> findByConversacionIdOrderByIdAsc(long conversacionId);

    List<MensajeJpaEntity> findByConversacionIdAndIdGreaterThanOrderByIdAsc(long conversacionId, long despuesDeId);

    long countByConversacionIdAndLeidoEnIsNullAndAutorNot(long conversacionId, String lector);

    /** Pendientes en todos los hilos de la persona, para el contador de la cabecera. */    @Query("""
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

    /** Un solo viaje para toda la bandeja: el último mensaje de cada hilo. */
    @Query("""
            select m from MensajeJpaEntity m
            where m.id in (select max(m2.id) from MensajeJpaEntity m2
                           where m2.conversacionId in :conversacionIds
                           group by m2.conversacionId)
            """)
    List<MensajeJpaEntity> ultimosDe(@Param("conversacionIds") Collection<Long> conversacionIds);

    @Query("""
            select m.conversacionId, count(m) from MensajeJpaEntity m
            where m.conversacionId in :conversacionIds and m.leidoEn is null and m.autor <> :lector
            group by m.conversacionId
            """)
    List<Object[]> contarSinLeerPorHilo(@Param("conversacionIds") Collection<Long> conversacionIds,
                                        @Param("lector") String lector);

    void deleteByConversacionId(long conversacionId);

    /** Los mensajes no sobreviven a su publicación, aunque el motor no imponga la clave foránea. */
    @Modifying(clearAutomatically = true)
    @Query("""
            delete from MensajeJpaEntity m
            where m.conversacionId in (select c.id from ConversacionJpaEntity c
                                       where c.publicacionId = :publicacionId)
            """)
    int borrarPorPublicacion(@Param("publicacionId") long publicacionId);
}
