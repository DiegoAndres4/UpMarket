package com.upmarket.catalogo.testsupport;

import com.upmarket.catalogo.application.port.out.PresenciaPort;
import java.time.Instant;
import java.util.Collection;
import java.util.HashMap;
import java.util.Map;
import java.util.stream.Collectors;

/** Últimos latidos en memoria: la aplicación no necesita Spring ni base de datos para probarse. */
public final class PresenciaEnMemoria implements PresenciaPort {

    private final Map<String, Instant> ultimas = new HashMap<>();

    @Override
    public void marcar(String usuario, Instant instante) {
        ultimas.put(usuario, instante);
    }

    @Override
    public Map<String, Instant> ultimasConexiones(Collection<String> usuarios) {
        return usuarios.stream()
                .filter(ultimas::containsKey)
                .collect(Collectors.toMap(usuario -> usuario, ultimas::get));
    }
}
