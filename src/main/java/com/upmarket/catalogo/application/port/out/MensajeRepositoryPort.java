package com.upmarket.catalogo.application.port.out;

import com.upmarket.catalogo.domain.model.Mensaje;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Map;

/** Mensajes de un hilo, en orden de envío. */
public interface MensajeRepositoryPort {

    Mensaje guardar(Mensaje mensaje);

    /** El hilo completo, del más viejo al más nuevo. */
    List<Mensaje> listar(long conversacionId);

    /** Solo lo posterior a {@code despuesDeId}: es lo que pide el sondeo de la interfaz. */
    List<Mensaje> listarDesde(long conversacionId, long despuesDeId);

    /** Pendientes en un hilo concreto, sin contar los que escribió el propio lector. */
    long contarSinLeer(long conversacionId, String lector);

    /** Total pendiente en todos los hilos de la persona, para el contador de la cabecera. */
    long contarSinLeerDe(String usuario);

    /**
     * El último mensaje de cada hilo, para la vista previa de la bandeja. Se pide en bloque y no uno
     * por hilo: la bandeja no puede costar una consulta por fila.
     */
    Map<Long, Mensaje> ultimosDe(Collection<Long> conversacionIds);

    /** Pendientes por hilo. Los hilos que no aparecen no tienen nada pendiente para ese lector. */
    Map<Long, Long> contarSinLeerPorHilo(Collection<Long> conversacionIds, String lector);

    /** Marca como leídos los mensajes del otro participante; devuelve cuántos cambiaron. */
    int marcarLeidos(long conversacionId, String lector, Instant cuando);

    void eliminarPorConversacion(long conversacionId);
}
