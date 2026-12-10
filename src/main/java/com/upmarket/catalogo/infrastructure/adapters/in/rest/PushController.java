package com.upmarket.catalogo.infrastructure.adapters.in.rest;

import com.upmarket.catalogo.application.port.in.PushUseCase;
import com.upmarket.catalogo.application.port.out.SuscripcionPush;
import com.upmarket.catalogo.domain.exception.ValorInvalidoException;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * Alta y baja de las suscripciones Web Push del usuario autenticado. La identidad sale del token,
 * nunca del cuerpo: un usuario no puede registrar el navegador de otro.
 */
@RestController
public class PushController {

    private final PushUseCase push;

    public PushController(PushUseCase push) {
        this.push = push;
    }

    public record ClaveResponse(String clavePublica) {
    }

    public record ClavesRequest(String p256dh, String auth) {
    }

    public record SuscripcionRequest(String endpoint, ClavesRequest keys) {
    }

    public record BajaRequest(String endpoint) {
    }

    public record SesionRequest(String endpoint, Boolean activa) {
    }

    @GetMapping("/api/push/clave")
    public ClaveResponse clave() {
        return new ClaveResponse(push.clavePublica());
    }

    @PostMapping("/api/push/suscripcion")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void suscribir(@RequestBody(required = false) SuscripcionRequest peticion) {
        if (peticion == null || peticion.keys() == null) {
            throw new ValorInvalidoException("La suscripción push es obligatoria");
        }
        push.suscribir(ActorActual.obtener(),
                new SuscripcionPush(peticion.endpoint(), peticion.keys().p256dh(), peticion.keys().auth(), true));
    }

    /** Al cerrar sesión el navegador se marca sin sesión: el aviso seguirá llegando, pero genérico. */
    @PostMapping("/api/push/sesion")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void sesion(@RequestBody(required = false) SesionRequest peticion) {
        if (peticion == null || peticion.endpoint() == null) {
            throw new ValorInvalidoException("El endpoint de la suscripción push es obligatorio");
        }
        push.marcarSesion(ActorActual.obtener(), peticion.endpoint(), Boolean.TRUE.equals(peticion.activa()));
    }

    @DeleteMapping("/api/push/suscripcion")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void desuscribir(@RequestBody(required = false) BajaRequest peticion) {
        push.desuscribir(ActorActual.obtener(), peticion == null ? null : peticion.endpoint());
    }
}
