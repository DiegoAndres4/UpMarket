package com.upmarket.catalogo.testsupport;

import com.upmarket.catalogo.application.port.out.ConversacionRepositoryPort;
import com.upmarket.catalogo.domain.model.Conversacion;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/** Doble en memoria para probar la aplicación sin base de datos. */
public class ConversacionRepositoryEnMemoria implements ConversacionRepositoryPort {

    private final Map<Long, Conversacion> porId = new LinkedHashMap<>();
    private long siguienteId = 1;

    @Override
    public Conversacion guardar(Conversacion conversacion) {
        Conversacion guardada = conversacion;
        if (conversacion.id() == null) {
            guardada = new Conversacion(siguienteId++, conversacion.publicacionId(), conversacion.comprador(),
                    conversacion.vendedor(), conversacion.creadaEn(), conversacion.ultimoMensajeEn());
        }
        porId.put(guardada.id(), guardada);
        return guardada;
    }

    @Override
    public Optional<Conversacion> buscar(long id) {
        return Optional.ofNullable(porId.get(id));
    }

    @Override
    public Optional<Conversacion> buscarPorPublicacionYComprador(long publicacionId, String comprador) {
        return porId.values().stream()
                .filter(c -> c.publicacionId() == publicacionId && c.esComprador(comprador))
                .findFirst();
    }

    @Override
    public List<Conversacion> listarConMensajes(String usuario) {
        return porId.values().stream()
                .filter(c -> c.participa(usuario) && c.ultimoMensajeEn() != null)
                .sorted(Comparator.comparing(Conversacion::ultimoMensajeEn).reversed()
                        .thenComparing(Conversacion::id, Comparator.reverseOrder()))
                .toList();
    }

    @Override
    public void eliminarPorPublicacion(long publicacionId) {
        List<Long> aBorrar = new ArrayList<>();
        porId.values().stream().filter(c -> c.publicacionId() == publicacionId).forEach(c -> aBorrar.add(c.id()));
        aBorrar.forEach(porId::remove);
    }
}
