package com.upmarket.catalogo.application.port.in;

import com.upmarket.catalogo.domain.model.Actor;

/** Presencia del usuario autenticado: un latido periódico desde la interfaz. */
public interface PresenciaUseCase {

    /** Registra que el usuario sigue conectado ahora mismo. */
    void latido(Actor actor);
}
