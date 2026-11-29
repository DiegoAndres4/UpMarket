package com.upmarket.catalogo.domain.model;

import com.upmarket.catalogo.domain.exception.ValorInvalidoException;
import java.time.Instant;

/** Un mensaje dentro de un hilo. Solo texto: los adjuntos no forman parte de esta versión. */
public record Mensaje(Long id, long conversacionId, String autor, String cuerpo,
                      Instant enviadoEn, Instant leidoEn) {

    public static final int MAX_CUERPO = 2000;
    public static final int MAX_AUTOR = 120;

    public Mensaje {
        autor = autor == null ? "" : autor.trim();
        if (autor.isEmpty() || autor.length() > MAX_AUTOR) {
            throw new ValorInvalidoException("El autor del mensaje es obligatorio");
        }
        cuerpo = cuerpo == null ? "" : cuerpo.trim();
        if (cuerpo.isEmpty()) {
            throw new ValorInvalidoException("El mensaje no puede estar vacío");
        }
        if (cuerpo.length() > MAX_CUERPO) {
            throw new ValorInvalidoException("El mensaje no puede superar los " + MAX_CUERPO + " caracteres");
        }
        if (enviadoEn == null) {
            throw new ValorInvalidoException("La fecha de envío es obligatoria");
        }
    }

    /** Un mensaje recién escrito: sin identificador y pendiente de lectura. */
    public static Mensaje nuevo(long conversacionId, String autor, String cuerpo, Instant ahora) {
        return new Mensaje(null, conversacionId, autor, cuerpo, ahora, null);
    }

    public boolean esDe(String usuario) {
        return autor.equals(usuario);
    }

    /** Pendiente para quien lee: no lo escribió y nadie lo ha marcado como leído. */
    public boolean sinLeerPara(String usuario) {
        return leidoEn == null && !esDe(usuario);
    }

    /** Marca la lectura sin mover la fecha original si ya estaba leído. */
    public Mensaje marcarLeido(Instant cuando) {
        if (leidoEn != null || cuando == null) {
            return this;
        }
        return new Mensaje(id, conversacionId, autor, cuerpo, enviadoEn, cuando);
    }
}
