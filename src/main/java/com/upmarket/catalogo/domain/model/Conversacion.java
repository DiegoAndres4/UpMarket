package com.upmarket.catalogo.domain.model;

import com.upmarket.catalogo.domain.exception.AccesoDenegadoException;
import com.upmarket.catalogo.domain.exception.ValorInvalidoException;
import java.time.Instant;

/**
 * Hilo de mensajes entre dos personas. Hay uno solo por pareja, sin importar la publicación: volver a
 * contactar (por cualquier aviso) retoma el mismo hilo en lugar de abrir otro.
 *
 * <p>El vendedor/comprador son solo roles del momento en que se abrió; la identidad del hilo es la
 * pareja de personas.
 */
public record Conversacion(Long id, String comprador, String vendedor,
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
    public static Conversacion abrir(String comprador, String vendedor, Instant ahora) {
        return new Conversacion(null, comprador, vendedor, ahora, null);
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

    /** ¿Es el hilo de estas dos personas, en cualquier orden? */
    public boolean esParDe(String uno, String otro) {
        return (comprador.equals(uno) && vendedor.equals(otro))
                || (comprador.equals(otro) && vendedor.equals(uno));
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
        return new Conversacion(id, comprador, vendedor, creadaEn, cuando);
    }

    private static String limpiar(String valor, String mensaje) {
        String limpio = valor == null ? "" : valor.trim();
        if (limpio.isEmpty() || limpio.length() > MAX_USUARIO) {
            throw new ValorInvalidoException(mensaje);
        }
        return limpio;
    }
}
