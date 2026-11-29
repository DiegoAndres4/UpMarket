package com.upmarket.catalogo.domain;

import static com.upmarket.catalogo.testsupport.Datos.AHORA;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.upmarket.catalogo.domain.exception.AccesoDenegadoException;
import com.upmarket.catalogo.domain.exception.ValorInvalidoException;
import com.upmarket.catalogo.domain.model.Conversacion;
import java.time.Instant;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class ConversacionTest {

    private static Conversacion hilo() {
        return Conversacion.abrir(9, "ana", "maria", AHORA);
    }

    @Test
    @DisplayName("Nadie abre un hilo consigo mismo, ni cambiando mayúsculas")
    void noSeAbreConsigoMismo() {
        assertThrows(ValorInvalidoException.class, () -> Conversacion.abrir(9, "maria", "maria", AHORA));
        assertThrows(ValorInvalidoException.class, () -> Conversacion.abrir(9, "maria", "MARIA ", AHORA));
    }

    @Test
    @DisplayName("Abrir deja el hilo sin identificador, sin mensajes y con la fecha recibida")
    void abreSinMensajes() {
        Conversacion c = hilo();
        assertNull(c.id());
        assertNull(c.ultimoMensajeEn());
        assertEquals(9, c.publicacionId());
        assertEquals(AHORA, c.creadaEn());
    }

    @Test
    @DisplayName("Solo los dos participantes están dentro del hilo")
    void participantes() {
        Conversacion c = hilo();
        assertTrue(c.participa("ana"));
        assertTrue(c.participa("maria"));
        assertFalse(c.participa("pedro"));
        assertTrue(c.esComprador("ana"));
        assertTrue(c.esVendedor("maria"));
    }

    @Test
    @DisplayName("El interlocutor es el otro, y un tercero no puede ni preguntarlo")
    void interlocutor() {
        Conversacion c = hilo();
        assertEquals("maria", c.interlocutorDe("ana"));
        assertEquals("ana", c.interlocutorDe("maria"));
        assertThrows(AccesoDenegadoException.class, () -> c.interlocutorDe("pedro"));
    }

    @Test
    @DisplayName("El último mensaje solo avanza: una fecha vieja no reordena la bandeja")
    void ultimoMensajeNoRetrocede() {
        Instant despues = AHORA.plusSeconds(60);
        Conversacion conMensaje = hilo().conUltimoMensaje(despues);
        assertEquals(despues, conMensaje.ultimoMensajeEn());
        assertEquals(despues, conMensaje.conUltimoMensaje(AHORA).ultimoMensajeEn());
        assertEquals(despues, conMensaje.conUltimoMensaje(despues).ultimoMensajeEn());
    }
}
