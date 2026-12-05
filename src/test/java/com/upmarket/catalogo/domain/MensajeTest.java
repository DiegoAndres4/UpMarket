package com.upmarket.catalogo.domain;

import static com.upmarket.catalogo.testsupport.Datos.AHORA;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.upmarket.catalogo.domain.exception.ValorInvalidoException;
import com.upmarket.catalogo.domain.model.Mensaje;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class MensajeTest {

    @Test
    @DisplayName("Un mensaje vacío, solo con espacios o sin autor no se envía")
    void cuerpoYAutorObligatorios() {
        assertThrows(ValorInvalidoException.class, () -> Mensaje.nuevo(1, "ana", "   ", AHORA));
        assertThrows(ValorInvalidoException.class, () -> Mensaje.nuevo(1, "ana", null, AHORA));
        assertThrows(ValorInvalidoException.class, () -> Mensaje.nuevo(1, "  ", "hola", AHORA));
    }

    @Test
    @DisplayName("El cuerpo admite 2000 caracteres y rechaza 2001")
    void limiteDeCuerpo() {
        assertEquals(2000, Mensaje.nuevo(1, "ana", "a".repeat(2000), AHORA).cuerpo().length());
        assertThrows(ValorInvalidoException.class, () -> Mensaje.nuevo(1, "ana", "a".repeat(2001), AHORA));
    }

    @Test
    @DisplayName("Un mensaje puede ser solo una imagen; sin texto ni imagen no se envía")
    void imagenSinTextoEsValida() {
        Mensaje soloImagen = Mensaje.nuevo(1, "ana", "", "/api/fotos/foto.png", AHORA);
        assertEquals("/api/fotos/foto.png", soloImagen.adjunto());
        assertEquals("", soloImagen.cuerpo());
        assertEquals("Imagen", soloImagen.resumen());

        Mensaje conPie = Mensaje.nuevo(1, "ana", "Mira", "/api/fotos/foto.png", AHORA);
        assertEquals("Mira", conPie.resumen());

        assertThrows(ValorInvalidoException.class, () -> Mensaje.nuevo(1, "ana", "   ", "   ", AHORA));
    }

    @Test
    @DisplayName("El adjunto admite 500 caracteres y rechaza 501")
    void limiteDeAdjunto() {
        String justo = "/api/fotos/" + "a".repeat(489);
        assertEquals(500, Mensaje.nuevo(1, "ana", "", justo, AHORA).adjunto().length());
        assertThrows(ValorInvalidoException.class,
                () -> Mensaje.nuevo(1, "ana", "", "/api/fotos/" + "a".repeat(490), AHORA));
    }

    @Test
    @DisplayName("Quien escribe no ve su propio mensaje como pendiente")
    void elAutorNoTienePendientes() {
        Mensaje m = Mensaje.nuevo(1, "ana", "hola", AHORA);
        assertFalse(m.sinLeerPara("ana"));
        assertTrue(m.sinLeerPara("maria"));
    }

    @Test
    @DisplayName("Marcar leído conserva la primera fecha y deja de estar pendiente")
    void marcarLeidoNoSePisa() {
        Mensaje leido = Mensaje.nuevo(1, "ana", "hola", AHORA).marcarLeido(AHORA.plusSeconds(5));
        assertEquals(AHORA.plusSeconds(5), leido.leidoEn());
        assertFalse(leido.sinLeerPara("maria"));
        assertEquals(AHORA.plusSeconds(5), leido.marcarLeido(AHORA.plusSeconds(90)).leidoEn());
    }
}
