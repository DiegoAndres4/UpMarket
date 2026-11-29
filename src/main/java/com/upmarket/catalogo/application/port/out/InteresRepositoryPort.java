package com.upmarket.catalogo.application.port.out;

import com.upmarket.catalogo.domain.model.Interesado;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

/** Personas que pidieron el contacto de una publicación. */
public interface InteresRepositoryPort {

    /** Registra una solicitud: crea la fila o actualiza fecha y contador si la persona ya estaba. */
    void registrar(long publicacionId, String usuario, Instant ahora);

    /** Personas interesadas, la más reciente primero. */
    List<Interesado> listar(long publicacionId);

    /**
     * Usuario de una fila de interés. El vendedor lo necesita para abrir el chat sin que el usuario
     * (que suele ser el correo) llegue nunca a la interfaz.
     */
    Optional<String> usuarioDelInteres(long publicacionId, long interesId);

    /** Limpia el historial cuando la publicación se elimina de verdad. */
    void eliminarPorPublicacion(long publicacionId);
}
