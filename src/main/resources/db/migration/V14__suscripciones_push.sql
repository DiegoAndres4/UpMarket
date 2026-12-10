-- Suscripciones Web Push del chat: una fila por navegador/dispositivo y usuario.
-- El endpoint es único: volver a suscribirse desde el mismo navegador actualiza la fila.
CREATE TABLE IF NOT EXISTS suscripcion_push (
    id         BIGINT       NOT NULL AUTO_INCREMENT,
    usuario    VARCHAR(120) NOT NULL,
    endpoint   VARCHAR(512) NOT NULL,
    p256dh     VARCHAR(200) NOT NULL,
    auth       VARCHAR(100) NOT NULL,
    creada_en  DATETIME(6)  NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_suscripcion_push_endpoint (endpoint),
    KEY idx_suscripcion_push_usuario (usuario)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;
