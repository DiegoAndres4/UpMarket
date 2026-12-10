-- Distingue si el navegador sigue con sesión iniciada. Al cerrar sesión no se borra la
-- suscripción (para que el aviso siga llegando), solo se marca sin sesión: el backend enviará
-- un aviso genérico sin el nombre ni el mensaje.
ALTER TABLE suscripcion_push ADD COLUMN con_sesion BOOLEAN NOT NULL DEFAULT TRUE;
