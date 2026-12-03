package com.upmarket.catalogo.infrastructure.adapters.out.persistence;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

/**
 * Fila de {@code presencia}. Es un dato efímero: solo interesa el último latido, no el historial.
 * No cuelga de {@code perfil} porque un usuario puede latir antes de crear su perfil.
 */
@Entity
@Table(name = "presencia")
public class PresenciaJpaEntity {

    @Id
    @Column(length = 120)
    private String usuario;

    @Column(name = "ultima_conexion", nullable = false)
    private Instant ultimaConexion;

    protected PresenciaJpaEntity() {
    }

    public PresenciaJpaEntity(String usuario, Instant ultimaConexion) {
        this.usuario = usuario;
        this.ultimaConexion = ultimaConexion;
    }

    public String getUsuario() {
        return usuario;
    }

    public Instant getUltimaConexion() {
        return ultimaConexion;
    }

    public void marcar(Instant cuando) {
        this.ultimaConexion = cuando;
    }
}
