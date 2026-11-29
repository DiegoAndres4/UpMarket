-- Conversación entre el comprador que pidió el contacto de una publicación y su vendedor.
-- Hay una sola por pareja (publicación, comprador): volver a contactar retoma el mismo hilo.
CREATE TABLE IF NOT EXISTS conversacion (
    id                BIGINT       NOT NULL AUTO_INCREMENT,
    publicacion_id    BIGINT       NOT NULL,
    comprador         VARCHAR(120) NOT NULL,
    vendedor          VARCHAR(120) NOT NULL,
    creada_en         DATETIME(6)  NOT NULL,
    ultimo_mensaje_en DATETIME(6)  NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_conversacion_publicacion_comprador (publicacion_id, comprador),
    CONSTRAINT fk_conversacion_publicacion FOREIGN KEY (publicacion_id)
        REFERENCES publicacion (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- Mensajes del hilo. leido_en nulo significa «pendiente» para el otro participante; alcanza porque
-- el chat es de dos personas (con grupos haría falta una tabla de lecturas por usuario).
CREATE TABLE IF NOT EXISTS mensaje (
    id              BIGINT        NOT NULL AUTO_INCREMENT,
    conversacion_id BIGINT        NOT NULL,
    autor           VARCHAR(120)  NOT NULL,
    cuerpo          VARCHAR(2000) NOT NULL,
    enviado_en      DATETIME(6)   NOT NULL,
    leido_en        DATETIME(6)   NULL,
    PRIMARY KEY (id),
    KEY idx_mensaje_conversacion (conversacion_id, id),
    CONSTRAINT fk_mensaje_conversacion FOREIGN KEY (conversacion_id)
        REFERENCES conversacion (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;
