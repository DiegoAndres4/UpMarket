package com.upmarket.catalogo.application.service;

import com.upmarket.catalogo.application.port.in.PresenciaUseCase;
import com.upmarket.catalogo.application.port.out.PresenciaPort;
import com.upmarket.catalogo.domain.model.Actor;
import java.time.Clock;

/** Traduce un latido de la interfaz en la última conexión guardada, con el reloj del negocio. */
public class PresenciaService implements PresenciaUseCase {

    private final PresenciaPort presencia;
    private final Clock reloj;

    public PresenciaService(PresenciaPort presencia, Clock reloj) {
        this.presencia = presencia;
        this.reloj = reloj;
    }

    @Override
    public void latido(Actor actor) {
        presencia.marcar(actor.username(), reloj.instant());
    }
}
