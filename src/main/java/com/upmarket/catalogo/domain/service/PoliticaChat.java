package com.upmarket.catalogo.domain.service;

import com.upmarket.catalogo.domain.exception.AccesoDenegadoException;
import com.upmarket.catalogo.domain.model.Actor;
import com.upmarket.catalogo.domain.model.Conversacion;
import com.upmarket.catalogo.domain.model.Publicacion;

/**
 * Quién puede abrir un hilo y quién puede leerlo.
 *
 * <p>Las dos vías de apertura son distintas y no se mezclan: el comprador abre pidiendo el contacto
 * del aviso, y el vendedor abre escribiendo a alguien que ya mostró interés. El interés en sí no se
 * comprueba aquí: es un dato guardado y lo verifica el servicio de aplicación.
 */
public class PoliticaChat {

    private final PoliticaAcceso acceso;

    public PoliticaChat(PoliticaAcceso acceso) {
        this.acceso = acceso;
    }

    /** Leer y escribir: solo las dos personas del hilo. */
    public void asegurarParticipa(Conversacion conversacion, Actor actor) {
        if (!conversacion.participa(actor.username())) {
            throw new AccesoDenegadoException("No participas en esta conversación");
        }
    }

    /** El comprador abre pidiendo el contacto: ni el autor del aviso ni un ADMIN lo hacen así. */
    public void asegurarCompradorInicia(Publicacion publicacion, Actor actor) {
        if (acceso.esAutor(publicacion, actor)) {
            throw new AccesoDenegadoException("El vendedor no abre el hilo como comprador");
        }
        if (actor.esAdmin()) {
            throw new AccesoDenegadoException("El administrador no participa en los mensajes");
        }
    }

    /**
     * Solo el vendedor del aviso. Se comprueba antes de mirar ningún dato del interesado: así el 403 no
     * revela si ese interés existe.
     */
    public void asegurarSoloVendedor(Publicacion publicacion, Actor actor) {
        if (!acceso.esAutor(publicacion, actor)) {
            throw new AccesoDenegadoException(
                    "Solo el vendedor puede escribir a los interesados de su publicación");
        }
    }

    /** El vendedor abre con alguien interesado en su aviso, y nunca consigo mismo. */
    public void asegurarVendedorInicia(Publicacion publicacion, Actor actor, String interesado) {
        asegurarSoloVendedor(publicacion, actor);
        if (actor.username().equals(interesado)) {
            throw new AccesoDenegadoException("No puedes escribirte a ti mismo");
        }
    }
}
