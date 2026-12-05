-- Una imagen opcional por mensaje. Nulo en los mensajes de solo texto: el cuerpo vacío con
-- adjunto es un mensaje de imagen sin pie de foto.
ALTER TABLE mensaje ADD COLUMN adjunto VARCHAR(500) NULL AFTER cuerpo;
