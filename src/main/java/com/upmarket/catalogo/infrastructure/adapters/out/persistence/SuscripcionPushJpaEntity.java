package com.upmarket.catalogo.infrastructure.adapters.out.persistence;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.time.Instant;

/** Fila de {@code suscripcion_push}: un navegador/dispositivo suscrito a los avisos de un usuario. */
@Entity
@Table(name = "suscripcion_push",
        uniqueConstraints = @UniqueConstraint(name = "uk_suscripcion_push_endpoint",
                columnNames = "endpoint"))
public class SuscripcionPushJpaEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String usuario;

    @Column(nullable = false, length = 512)
    private String endpoint;

    @Column(nullable = false, length = 200)
    private String p256dh;

    @Column(nullable = false, length = 100)
    private String auth;

    @Column(name = "creada_en", nullable = false)
    private Instant creadaEn;

    @Column(name = "con_sesion", nullable = false)
    private boolean conSesion = true;

    protected SuscripcionPushJpaEntity() {
    }

    public SuscripcionPushJpaEntity(String usuario, String endpoint, String p256dh, String auth, Instant creadaEn,
                                    boolean conSesion) {
        this.usuario = usuario;
        this.endpoint = endpoint;
        this.p256dh = p256dh;
        this.auth = auth;
        this.creadaEn = creadaEn;
        this.conSesion = conSesion;
    }

    public String getUsuario() {
        return usuario;
    }

    public String getEndpoint() {
        return endpoint;
    }

    public String getP256dh() {
        return p256dh;
    }

    public String getAuth() {
        return auth;
    }

    public Instant getCreadaEn() {
        return creadaEn;
    }

    public boolean isConSesion() {
        return conSesion;
    }

    /** Mismo navegador que vuelve a suscribirse (o cambia de cuenta): se reutiliza la fila. */
    public void actualizar(String usuario, String p256dh, String auth, Instant cuando, boolean conSesion) {
        this.usuario = usuario;
        this.p256dh = p256dh;
        this.auth = auth;
        this.creadaEn = cuando;
        this.conSesion = conSesion;
    }

    public void marcarSesion(boolean conSesion) {
        this.conSesion = conSesion;
    }
}
