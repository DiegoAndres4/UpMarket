package com.upmarket.catalogo.infrastructure.adapters.out.persistence;

import com.upmarket.catalogo.domain.model.Mensaje;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

/** Fila de {@code mensaje}. */
@Entity
@Table(name = "mensaje")
public class MensajeJpaEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "conversacion_id", nullable = false)
    private long conversacionId;

    @Column(nullable = false, length = 120)
    private String autor;

    @Column(nullable = false, length = 2000)
    private String cuerpo;

    /** URL de la imagen adjunta; nula en los mensajes de solo texto. */
    @Column(length = 500)
    private String adjunto;

    @Column(name = "enviado_en", nullable = false)
    private Instant enviadoEn;

    /** Nulo mientras nadie lo haya leído; alcanza porque el hilo es de dos personas. */
    @Column(name = "leido_en")
    private Instant leidoEn;

    protected MensajeJpaEntity() {
    }

    public MensajeJpaEntity(Mensaje mensaje) {
        this.conversacionId = mensaje.conversacionId();
        this.autor = mensaje.autor();
        this.cuerpo = mensaje.cuerpo();
        this.adjunto = mensaje.adjunto();
        this.enviadoEn = mensaje.enviadoEn();
        this.leidoEn = mensaje.leidoEn();
    }

    public void marcarLeido(Instant cuando) {
        if (this.leidoEn == null) {
            this.leidoEn = cuando;
        }
    }

    public long getConversacionId() {
        return conversacionId;
    }

    public Mensaje aDominio() {
        return new Mensaje(id, conversacionId, autor, cuerpo, adjunto, enviadoEn, leidoEn);
    }
}
