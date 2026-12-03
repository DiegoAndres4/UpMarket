-- Último latido de cada usuario. Solo interesa el valor actual (presencia), no un historial.
-- No cuelga de perfil: el latido puede llegar antes de que exista la fila del perfil.
-- En dev/H2 el esquema lo crea Hibernate (ddl-auto: update).
CREATE TABLE IF NOT EXISTS presencia (
    usuario         VARCHAR(120) NOT NULL,
    ultima_conexion DATETIME(6)  NOT NULL,
    PRIMARY KEY (usuario)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;
