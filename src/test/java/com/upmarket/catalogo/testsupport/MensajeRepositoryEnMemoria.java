package com.upmarket.catalogo.testsupport;

import com.upmarket.catalogo.application.port.out.ConversacionRepositoryPort;
import com.upmarket.catalogo.application.port.out.MensajeRepositoryPort;
import com.upmarket.catalogo.domain.model.Conversacion;
import com.upmarket.catalogo.domain.model.Mensaje;
import java.time.Instant;
import java.util.Collection;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Doble en memoria. Necesita las conversaciones para saber en cuáles participa una persona: el total
 * pendiente cruza hilos.
 */
public class MensajeRepositoryEnMemoria implements MensajeRepositoryPort {

    private final ConversacionRepositoryPort conversaciones;
    private final Map<Long, Mensaje> porId = new LinkedHashMap<>();
    private long siguienteId = 1;

    public MensajeRepositoryEnMemoria(ConversacionRepositoryPort conversaciones) {
        this.conversaciones = conversaciones;
    }

    @Override
    public Mensaje guardar(Mensaje mensaje) {
        Mensaje guardado = mensaje;
        if (mensaje.id() == null) {
            guardado = new Mensaje(siguienteId++, mensaje.conversacionId(), mensaje.autor(), mensaje.cuerpo(),
                    mensaje.adjunto(), mensaje.enviadoEn(), mensaje.leidoEn());
        }
        porId.put(guardado.id(), guardado);
        return guardado;
    }

    @Override
    public List<Mensaje> listar(long conversacionId) {
        return porId.values().stream().filter(m -> m.conversacionId() == conversacionId).toList();
    }

    @Override
    public List<Mensaje> listarDesde(long conversacionId, long despuesDeId) {
        return porId.values().stream()
                .filter(m -> m.conversacionId() == conversacionId && m.id() > despuesDeId)
                .toList();
    }

    @Override
    public long contarSinLeer(long conversacionId, String lector) {
        return porId.values().stream()
                .filter(m -> m.conversacionId() == conversacionId && m.sinLeerPara(lector))
                .count();
    }

    @Override
    public long contarSinLeerDe(String usuario) {
        return porId.values().stream()
                .filter(m -> m.sinLeerPara(usuario))
                .filter(m -> enHiloDe(m.conversacionId(), usuario))
                .count();
    }

    @Override
    public int marcarLeidos(long conversacionId, String lector, Instant cuando) {
        int cambiados = 0;
        for (Map.Entry<Long, Mensaje> entrada : porId.entrySet()) {
            Mensaje m = entrada.getValue();
            if (m.conversacionId() == conversacionId && m.sinLeerPara(lector)) {
                entrada.setValue(m.marcarLeido(cuando));
                cambiados++;
            }
        }
        return cambiados;
    }

    @Override
    public void eliminarPorConversacion(long conversacionId) {
        porId.values().removeIf(m -> m.conversacionId() == conversacionId);
    }

    @Override
    public Map<Long, Mensaje> ultimosDe(Collection<Long> conversacionIds) {
        Map<Long, Mensaje> ultimos = new HashMap<>();
        for (Mensaje m : porId.values()) {
            if (conversacionIds.contains(m.conversacionId())) {
                ultimos.put(m.conversacionId(), m);
            }
        }
        return ultimos;
    }

    @Override
    public Map<Long, Long> contarSinLeerPorHilo(Collection<Long> conversacionIds, String lector) {
        Map<Long, Long> pendientes = new HashMap<>();
        for (Mensaje m : porId.values()) {
            if (conversacionIds.contains(m.conversacionId()) && m.sinLeerPara(lector)) {
                pendientes.merge(m.conversacionId(), 1L, Long::sum);
            }
        }
        return pendientes;
    }

    private boolean enHiloDe(long conversacionId, String usuario) {
        return conversaciones.buscar(conversacionId).filter(c -> c.participa(usuario)).isPresent();
    }
}
