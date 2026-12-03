package com.upmarket.catalogo.infrastructure.adapters.in.rest;

import com.upmarket.catalogo.application.port.in.PresenciaUseCase;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * Latido de presencia del usuario autenticado. La interfaz lo envía cada 30 s mientras haya sesión
 * abierta; el chat, al sondear, muestra si el interlocutor latió hace menos de un minuto.
 */
@RestController
public class PresenciaController {

    private final PresenciaUseCase presencia;

    public PresenciaController(PresenciaUseCase presencia) {
        this.presencia = presencia;
    }

    @PostMapping("/api/presencia")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void latido() {
        presencia.latido(ActorActual.obtener());
    }
}
