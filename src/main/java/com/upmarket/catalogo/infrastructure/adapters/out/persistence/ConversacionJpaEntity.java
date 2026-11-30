package com.upmarket.catalogo.infrastructure.adapters.out.persistence;

import com.upmarket.catalogo.domain.model.Conversacion;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

/** Fila de {@code conversacion}. Un hilo por pareja de personas (sin publicación). */
@Entity
@Table(name = "conversacion")
public class ConversacionJpaEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String comprador;

    @Column(nullable = false, length = 120)
    private String vendedor;

    @Column(name = "creada_en", nullable = false)
    private Instant creadaEn;

    /** Nulo mientras el hilo no tenga mensajes; es lo que separa un hilo vacío de uno con vida. */
    @Column(name = "ultimo_mensaje_en")
    private Instant ultimoMensajeEn;

    protected ConversacionJpaEntity() {
    }

    public ConversacionJpaEntity(Conversacion conversacion) {
        this.comprador = conversacion.comprador();
        this.vendedor = conversacion.vendedor();
        this.creadaEn = conversacion.creadaEn();
        this.ultimoMensajeEn = conversacion.ultimoMensajeEn();
    }

    /** Lo único que cambia en un hilo ya abierto es su último mensaje. */
    public void actualizar(Conversacion conversacion) {
        this.ultimoMensajeEn = conversacion.ultimoMensajeEn();
    }

    public Conversacion aDominio() {
        return new Conversacion(id, comprador, vendedor, creadaEn, ultimoMensajeEn);
    }
}
