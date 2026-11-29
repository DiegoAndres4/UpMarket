package com.upmarket.catalogo.application.port.in;

import java.time.Instant;

/**
 * Persona que pidió el contacto, con el nombre y el celular ya resueltos desde su perfil.
 *
 * <p>{@code interesId} es el identificador de la solicitud, no de la persona: permite al vendedor abrir
 * el chat con ella sin que su usuario —que suele ser el correo— salga nunca de la base de datos.
 */
public record InteresadoVista(long interesId, String nombre, String telefono, int veces, Instant ultimaVez) {
}
