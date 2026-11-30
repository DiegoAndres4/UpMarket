-- El chat pasa a ser por pareja de personas (ya no por publicación).
-- 1) Fusiona los hilos duplicados de una misma pareja en el más reciente (mayor id), moviendo sus mensajes.
CREATE TEMPORARY TABLE par_keeper (
    a VARCHAR(120) NOT NULL,
    b VARCHAR(120) NOT NULL,
    keeper BIGINT NOT NULL,
    PRIMARY KEY (a, b)
);

INSERT INTO par_keeper (a, b, keeper)
SELECT LEAST(comprador, vendedor) AS a, GREATEST(comprador, vendedor) AS b, MAX(id) AS keeper
FROM conversacion
GROUP BY LEAST(comprador, vendedor), GREATEST(comprador, vendedor);

UPDATE mensaje m
JOIN conversacion c ON c.id = m.conversacion_id
JOIN par_keeper k ON k.a = LEAST(c.comprador, c.vendedor) AND k.b = GREATEST(c.comprador, c.vendedor)
SET m.conversacion_id = k.keeper
WHERE m.conversacion_id <> k.keeper;

UPDATE conversacion c
JOIN (SELECT conversacion_id, MAX(enviado_en) AS ultimo FROM mensaje GROUP BY conversacion_id) x
  ON x.conversacion_id = c.id
SET c.ultimo_mensaje_en = x.ultimo;

DELETE c FROM conversacion c
JOIN par_keeper k ON k.a = LEAST(c.comprador, c.vendedor) AND k.b = GREATEST(c.comprador, c.vendedor)
WHERE c.id <> k.keeper;

DROP TEMPORARY TABLE par_keeper;

-- 2) Quita la publicación del hilo: el contexto del producto viaja en el mensaje inicial.
ALTER TABLE conversacion DROP FOREIGN KEY fk_conversacion_publicacion;
ALTER TABLE conversacion DROP INDEX uk_conversacion_publicacion_comprador;
ALTER TABLE conversacion DROP COLUMN publicacion_id;
