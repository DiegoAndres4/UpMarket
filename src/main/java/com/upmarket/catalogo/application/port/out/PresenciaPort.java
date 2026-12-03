package com.upmarket.catalogo.application.port.out;

import java.time.Instant;
import java.util.Collection;
import java.util.Map;

/**
 * Última señal de vida de cada usuario, para saber quién está en línea sin conexiones persistentes.
 * El chat sondea cada pocos segundos, así que un latido periódico es suficiente y no ata la presencia
 * a la vista de mensajes: vale para cualquier pantalla de la aplicación.
 */
public interface PresenciaPort {

    /** Guarda que {@code usuario} sigue conectado en {@code instante}. */
    void marcar(String usuario, Instant instante);

    /** Último latido de cada usuario pedido; los que nunca latieron no aparecen en el mapa. */
    Map<String, Instant> ultimasConexiones(Collection<String> usuarios);
}
