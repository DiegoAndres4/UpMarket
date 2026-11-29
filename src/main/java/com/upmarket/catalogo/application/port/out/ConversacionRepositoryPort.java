package com.upmarket.catalogo.application.port.out;

import com.upmarket.catalogo.domain.model.Conversacion;
import java.util.List;
import java.util.Optional;

/** Hilos de mensajes entre un comprador y el vendedor de una publicación. */
public interface ConversacionRepositoryPort {

    /** Inserta el hilo si es nuevo y actualiza su estado si ya existe. */
    Conversacion guardar(Conversacion conversacion);

    Optional<Conversacion> buscar(long id);

    /** El hilo de esta persona sobre este aviso, si ya lo abrió. */
    Optional<Conversacion> buscarPorPublicacionYComprador(long publicacionId, String comprador);

    /**
     * Hilos en los que participa la persona y que ya tienen algún mensaje, el más reciente primero.
     * Un hilo abierto y todavía vacío no aparece: no hay nada que leer.
     */
    List<Conversacion> listarConMensajes(String usuario);

    /** Limpia los hilos cuando la publicación se elimina de verdad. */
    void eliminarPorPublicacion(long publicacionId);
}
