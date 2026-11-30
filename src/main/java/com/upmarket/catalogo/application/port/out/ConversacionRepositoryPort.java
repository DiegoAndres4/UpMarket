package com.upmarket.catalogo.application.port.out;

import com.upmarket.catalogo.domain.model.Conversacion;
import java.util.List;
import java.util.Optional;

/** Hilos de mensajes entre dos personas (uno por pareja, sin importar la publicación). */
public interface ConversacionRepositoryPort {

    /** Inserta el hilo si es nuevo y actualiza su estado si ya existe. */
    Conversacion guardar(Conversacion conversacion);

    Optional<Conversacion> buscar(long id);

    /** El hilo de estas dos personas, en cualquier orden, si ya existe. */
    Optional<Conversacion> buscarPorPar(String uno, String otro);

    /**
     * Hilos en los que participa la persona y que ya tienen algún mensaje, el más reciente primero.
     * Un hilo abierto y todavía vacío no aparece: no hay nada que leer.
     */
    List<Conversacion> listarConMensajes(String usuario);
}
