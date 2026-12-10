package com.upmarket.catalogo.testsupport;

import com.upmarket.catalogo.application.port.out.SuscripcionPush;
import com.upmarket.catalogo.application.port.out.SuscripcionPushPort;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Suscripciones push en memoria, con el mismo contrato que el adaptador JPA. */
public final class SuscripcionPushEnMemoria implements SuscripcionPushPort {

    public final Map<String, List<SuscripcionPush>> porUsuario = new LinkedHashMap<>();

    @Override
    public void guardar(String usuario, SuscripcionPush suscripcion, Instant cuando) {
        List<SuscripcionPush> filas = porUsuario.computeIfAbsent(usuario, u -> new ArrayList<>());
        filas.removeIf(s -> s.endpoint().equals(suscripcion.endpoint()));
        filas.add(suscripcion);
    }

    @Override
    public List<SuscripcionPush> listar(String usuario) {
        return List.copyOf(porUsuario.getOrDefault(usuario, List.of()));
    }

    @Override
    public void eliminar(String usuario, String endpoint) {
        List<SuscripcionPush> filas = porUsuario.get(usuario);
        if (filas != null) {
            filas.removeIf(s -> s.endpoint().equals(endpoint));
        }
    }

    @Override
    public void marcarSesion(String usuario, String endpoint, boolean conSesion) {
        List<SuscripcionPush> filas = porUsuario.get(usuario);
        if (filas == null) {
            return;
        }
        for (int i = 0; i < filas.size(); i += 1) {
            SuscripcionPush actual = filas.get(i);
            if (actual.endpoint().equals(endpoint)) {
                filas.set(i, new SuscripcionPush(actual.endpoint(), actual.p256dh(), actual.auth(), conSesion));
            }
        }
    }

    @Override
    public void eliminarPorEndpoint(String endpoint) {
        porUsuario.values().forEach(filas -> filas.removeIf(s -> s.endpoint().equals(endpoint)));
    }
}
