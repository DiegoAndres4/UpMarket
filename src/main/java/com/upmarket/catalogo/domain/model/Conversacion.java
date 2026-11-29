package com.upmarket.catalogo.domain.model;

import com.upmarket.catalogo.domain.exception.AccesoDenegadoException;
import com.upmarket.catalogo.domain.exception.ValorInvalidoException;
import java.time.Instant;

/**
 * Hilo entre el comprador que pidió el contacto de una publicación y su vendedor. Hay uno solo por
 * pareja (publicación, comprador): volver a contactar retoma el mismo hilo en lugar de abrir otro.
 *
 * <p>El vendedor se copia aquí y no se resuelve contra la publicación en cada consulta: la bandeja
 * pregunta «¿participo en esto?» sobre una sola tabla, sin unir con el catálogo.
 */
public record Conversacion(Long id, long publicacionId, String comprador, String vendedor,
                           Instant creadaEn, Instant ultimoMensajeEn) {

    public static final int MAX_USUARIO = 120;

    public Conversacion {
        comprador = limpiar(comprador, "El comprador es obligatorio");
        vendedor = limpiar(vendedor, "El vendedor es obligatorio");
        if (comprador.equalsIgnoreCase(vendedor)) {
            throw new ValorInvalidoException("No puedes abrir una conversación contigo mismo");
        }
        if (creadaEn == null) {
            throw new ValorInvalidoException("La fecha de creación de la conversación es obligatoria");
        }
    }

    /** Un hilo recién abierto: todavía sin identificador y sin mensajes. */
    public static Conversacion abrir(long publicacionId, String comprador, String vendedor, Instant ahora) {
        return new Conversacion(null, publicacionId, comprador, vendedor, ahora, null);
    }

    public boolean participa(String usuario) {
        return esComprador(usuario) || esVendedor(usuario);
    }

    public boolean esComprador(String usuario) {
        return comprador.equals(usuario);
    }

    public boolean esVendedor(String usuario) {
        return vendedor.equals(usuario);
    }

    /** La otra persona del hilo. Un tercero no puede ni preguntarlo. */
    public String interlocutorDe(String usuario) {
        if (esComprador(usuario)) return vendedor;
        if (esVendedor(usuario)) return comprador;
        throw new AccesoDenegadoException("No participas en esta conversación");
    }

    /**
     * Copia con la marca del último mensaje, que es lo que ordena la bandeja. Nunca retrocede: un
     * mensaje con fecha anterior (o un reloj que va hacia atrás) no reordena nada.
     */
    public Conversacion conUltimoMensaje(Instant cuando) {
        if (cuando == null || (ultimoMensajeEn != null && !cuando.isAfter(ultimoMensajeEn))) {
            return this;
        }
        return new Conversacion(id, publicacionId, comprador, vendedor, creadaEn, cuando);
    }

    private static String limpiar(String valor, String mensaje) {
        String limpio = valor == null ? "" : valor.trim();
        if (limpio.isEmpty() || limpio.length() > MAX_USUARIO) {
            throw new ValorInvalidoException(mensaje);
        }
        return limpio;
    }
}
