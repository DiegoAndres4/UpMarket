package com.upmarket.catalogo.domain;

import static com.upmarket.catalogo.testsupport.Datos.AHORA;
import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.upmarket.catalogo.domain.exception.AccesoDenegadoException;
import com.upmarket.catalogo.domain.model.Conversacion;
import com.upmarket.catalogo.domain.model.Publicacion;
import com.upmarket.catalogo.domain.service.PoliticaAcceso;
import com.upmarket.catalogo.domain.service.PoliticaChat;
import com.upmarket.catalogo.testsupport.Datos;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class PoliticaChatTest {

    private final PoliticaChat politica = new PoliticaChat(new PoliticaAcceso());

    /** Aviso publicado por «maria». */
    private final Publicacion aviso = Datos.publicacion();

    @Test
    @DisplayName("El vendedor no abre el hilo por la vía del comprador")
    void vendedorNoAbreComoComprador() {
        assertThrows(AccesoDenegadoException.class,
                () -> politica.asegurarCompradorInicia(aviso, Datos.estudiante("maria")));
    }

    @Test
    @DisplayName("El administrador no participa en los mensajes")
    void adminNoAbreComoComprador() {
        assertThrows(AccesoDenegadoException.class,
                () -> politica.asegurarCompradorInicia(aviso, Datos.admin()));
    }

    @Test
    @DisplayName("Un comprador distinto del vendedor sí abre el hilo")
    void compradorAbre() {
        assertDoesNotThrow(() -> politica.asegurarCompradorInicia(aviso, Datos.estudiante("ana")));
    }

    @Test
    @DisplayName("El vendedor escribe a sus interesados, no a sí mismo ni a los avisos ajenos")
    void vendedorEscribeAInteresado() {
        assertDoesNotThrow(() -> politica.asegurarVendedorInicia(aviso, Datos.estudiante("maria"), "ana"));
        assertThrows(AccesoDenegadoException.class,
                () -> politica.asegurarVendedorInicia(aviso, Datos.estudiante("ana"), "maria"));
        assertThrows(AccesoDenegadoException.class,
                () -> politica.asegurarVendedorInicia(aviso, Datos.estudiante("maria"), "maria"));
    }

    @Test
    @DisplayName("El hilo es solo de sus dos participantes: un tercero autenticado no entra")
    void terceroNoParticipa() {
        Conversacion hilo = Conversacion.abrir(9, "ana", "maria", AHORA);
        assertDoesNotThrow(() -> politica.asegurarParticipa(hilo, Datos.estudiante("ana")));
        assertDoesNotThrow(() -> politica.asegurarParticipa(hilo, Datos.estudiante("maria")));
        assertThrows(AccesoDenegadoException.class,
                () -> politica.asegurarParticipa(hilo, Datos.estudiante("pedro")));
    }
}
