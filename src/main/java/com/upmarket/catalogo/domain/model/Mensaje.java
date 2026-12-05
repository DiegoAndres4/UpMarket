package com.upmarket.catalogo.domain.model;

import com.upmarket.catalogo.domain.exception.ValorInvalidoException;
import java.time.Instant;

/**
 * Un mensaje dentro de un hilo. Lleva texto, una imagen adjunta, o ambas cosas; la imagen solo
 * guarda su URL porque los bytes viven en el almacén de fotos.
 */
public record Mensaje(Long id, long conversacionId, String autor, String cuerpo, String adjunto,
                      Instant enviadoEn, Instant leidoEn) {

    public static final int MAX_CUERPO = 2000;
    public static final int MAX_AUTOR = 120;
    public static final int MAX_ADJUNTO = 500;

    public Mensaje {
        autor = autor == null ? "" : autor.trim();
        if (autor.isEmpty() || autor.length() > MAX_AUTOR) {
            throw new ValorInvalidoException("El autor del mensaje es obligatorio");
        }
        cuerpo = cuerpo == null ? "" : cuerpo.trim();
        if (cuerpo.length() > MAX_CUERPO) {
            throw new ValorInvalidoException("El mensaje no puede superar los " + MAX_CUERPO + " caracteres");
        }
        adjunto = adjunto == null ? "" : adjunto.trim();
        if (adjunto.length() > MAX_ADJUNTO) {
            throw new ValorInvalidoException("La imagen del mensaje no puede superar los " + MAX_ADJUNTO + " caracteres");
        }
        if (cuerpo.isEmpty() && adjunto.isEmpty()) {
            throw new ValorInvalidoException("El mensaje no puede estar vacío");
        }
        if (enviadoEn == null) {
            throw new ValorInvalidoException("La fecha de envío es obligatoria");
        }
    }

    /** Un mensaje recién escrito, solo texto: sin identificador y pendiente de lectura. */
    public static Mensaje nuevo(long conversacionId, String autor, String cuerpo, Instant ahora) {
        return nuevo(conversacionId, autor, cuerpo, null, ahora);
    }

    /** Un mensaje recién escrito que puede llevar imagen. La propiedad de la foto la valida el servicio. */
    public static Mensaje nuevo(long conversacionId, String autor, String cuerpo, String adjunto, Instant ahora) {
        return new Mensaje(null, conversacionId, autor, cuerpo, adjunto, ahora, null);
    }

    public boolean esDe(String usuario) {
        return autor.equals(usuario);
    }

    /** Pendiente para quien lee: no lo escribió y nadie lo ha marcado como leído. */
    public boolean sinLeerPara(String usuario) {
        return leidoEn == null && !esDe(usuario);
    }

    /** Texto corto para la bandeja, que no tiene espacio para la imagen. */
    public String resumen() {
        return cuerpo.isEmpty() ? "Imagen" : cuerpo;
    }

    /** Marca la lectura sin mover la fecha original si ya estaba leído. */
    public Mensaje marcarLeido(Instant cuando) {
        if (leidoEn != null || cuando == null) {
            return this;
        }
        return new Mensaje(id, conversacionId, autor, cuerpo, adjunto, enviadoEn, cuando);
    }
}
