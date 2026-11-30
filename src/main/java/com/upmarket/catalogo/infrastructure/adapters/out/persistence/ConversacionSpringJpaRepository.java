package com.upmarket.catalogo.infrastructure.adapters.out.persistence;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface ConversacionSpringJpaRepository extends JpaRepository<ConversacionJpaEntity, Long> {

    /** El hilo de estas dos personas, en cualquier orden. */
    @Query("""
            select c from ConversacionJpaEntity c
            where (c.comprador = :uno and c.vendedor = :otro)
               or (c.comprador = :otro and c.vendedor = :uno)
            order by c.id asc
            """)
    List<ConversacionJpaEntity> buscarPorPar(@Param("uno") String uno, @Param("otro") String otro);

    /**
     * Hilos con vida de una persona, el más reciente primero. «Tener mensajes» es tener fecha del
     * último: un hilo abierto y todavía vacío no tiene nada que leer.
     */
    @Query("""
            select c from ConversacionJpaEntity c
            where (c.comprador = :usuario or c.vendedor = :usuario)
              and c.ultimoMensajeEn is not null
            order by c.ultimoMensajeEn desc, c.id desc
            """)
    List<ConversacionJpaEntity> listarConMensajes(@Param("usuario") String usuario);
}
