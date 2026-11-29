package com.upmarket.catalogo.infrastructure.adapters.out.persistence;

import com.upmarket.catalogo.domain.model.Conversacion;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.time.Instant;

/** Fila de {@code conversacion}. La clave única impide un segundo hilo para el mismo aviso y comprador. */
@Entity
@Table(name = "conversacion",
        uniqueConstraints = @UniqueConstraint(name = "uk_conversacion_publicacion_comprador",
                columnNames = {"publicacion_id", "comprador"}))
public class ConversacionJpaEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "publicacion_id", nullable = false)
    private long publicacionId;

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
        this.publicacionId = conversacion.publicacionId();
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
        return new Conversacion(id, publicacionId, comprador, vendedor, creadaEn, ultimoMensajeEn);
    }
}
