package com.upmarket.catalogo.contract;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.upmarket.catalogo.application.port.out.ConversacionRepositoryPort;
import com.upmarket.catalogo.application.port.out.MensajeRepositoryPort;
import com.upmarket.catalogo.domain.model.Conversacion;
import com.upmarket.catalogo.domain.model.Mensaje;
import com.upmarket.catalogo.testsupport.Datos;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/**
 * Lo que cualquier implementación de los dos puertos de chat debe cumplir. Se ejecuta dos veces: sobre
 * el doble en memoria y sobre el adaptador JPA, así los dos se comportan igual.
 */
public abstract class ChatRepositoryContractTest {

    protected abstract ConversacionRepositoryPort conversaciones();

    protected abstract MensajeRepositoryPort mensajes();

    private Conversacion hilo(String comprador, String vendedor) {
        return conversaciones().guardar(Conversacion.abrir(comprador, vendedor, Datos.AHORA));
    }

    private Mensaje enviar(Conversacion hilo, String autor, String cuerpo, Duration despues) {
        return mensajes().guardar(Mensaje.nuevo(hilo.id(), autor, cuerpo, Datos.AHORA.plus(despues)));
    }

    @Test
    @DisplayName("Un hilo guardado recibe identificador y conserva sus datos")
    void guardaElHilo() {
        Conversacion c = hilo("ana", "maria");
        assertNotNull(c.id());
        assertEquals("ana", c.comprador());
        assertEquals("maria", c.vendedor());
        assertEquals(Datos.AHORA, c.creadaEn());
        assertTrue(c.ultimoMensajeEn() == null);
        assertEquals(c, conversaciones().buscar(c.id()).orElseThrow());
    }

    @Test
    @DisplayName("El hilo se encuentra por la pareja, en cualquier orden, y no por otra pareja")
    void buscaPorPar() {
        Conversacion c = hilo("ana", "maria");
        assertEquals(c.id(), conversaciones().buscarPorPar("ana", "maria").orElseThrow().id());
        assertEquals(c.id(), conversaciones().buscarPorPar("maria", "ana").orElseThrow().id());
        assertTrue(conversaciones().buscarPorPar("ana", "pedro").isEmpty());
    }

    @Test
    @DisplayName("La bandeja lista solo hilos con mensajes, del más reciente al más viejo")
    void bandejaSinHilosVaciosYOrdenada() {
        Conversacion viejo = hilo("ana", "maria");
        Conversacion nuevo = hilo("pedro", "maria");
        hilo("luis", "maria");
        conversaciones().guardar(viejo.conUltimoMensaje(Datos.AHORA));
        conversaciones().guardar(nuevo.conUltimoMensaje(Datos.AHORA.plusSeconds(60)));

        List<Long> deMaria = conversaciones().listarConMensajes("maria").stream().map(Conversacion::id).toList();
        assertEquals(List.of(nuevo.id(), viejo.id()), deMaria);
        assertTrue(conversaciones().listarConMensajes("luis").isEmpty());
        assertTrue(conversaciones().listarConMensajes("ajeno").isEmpty());
    }

    @Test
    @DisplayName("Los mensajes se listan en orden de envío")
    void mensajesEnOrdenDeEnvio() {
        Conversacion c = hilo("ana", "maria");
        enviar(c, "ana", "primero", Duration.ZERO);
        enviar(c, "maria", "segundo", Duration.ofSeconds(5));
        assertEquals(List.of("primero", "segundo"),
                mensajes().listar(c.id()).stream().map(Mensaje::cuerpo).toList());
    }

    @Test
    @DisplayName("El sondeo pide solo lo posterior al último mensaje que ya se ve")
    void listarDesdeSoloLoNuevo() {
        Conversacion c = hilo("ana", "maria");
        Mensaje primero = enviar(c, "ana", "primero", Duration.ZERO);
        enviar(c, "maria", "segundo", Duration.ofSeconds(5));
        assertEquals(List.of("segundo"),
                mensajes().listarDesde(c.id(), primero.id()).stream().map(Mensaje::cuerpo).toList());
    }

    @Test
    @DisplayName("Pendiente no es ni lo propio ni lo ya leído")
    void loPendienteIgnoraLoPropioYLoLeido() {
        Conversacion c = hilo("ana", "maria");
        enviar(c, "ana", "mio", Duration.ZERO);
        enviar(c, "maria", "tuyo", Duration.ofSeconds(5));
        // Cada uno tiene pendiente el mensaje del otro, y ninguno cuenta el suyo.
        assertEquals(1, mensajes().contarSinLeer(c.id(), "ana"));
        assertEquals(1, mensajes().contarSinLeer(c.id(), "maria"));
        // Ana lee: solo baja la de ella. La lectura es de quien lee, no del hilo.
        mensajes().marcarLeidos(c.id(), "ana", Datos.AHORA.plusSeconds(30));
        assertEquals(0, mensajes().contarSinLeer(c.id(), "ana"));
        assertEquals(1, mensajes().contarSinLeer(c.id(), "maria"));
    }

    @Test
    @DisplayName("Marcar leído devuelve cuántos mensajes cambiaron y no repite")
    void marcarLeidosDevuelveCuantos() {
        Conversacion c = hilo("ana", "maria");
        enviar(c, "ana", "uno", Duration.ZERO);
        enviar(c, "ana", "dos", Duration.ofSeconds(1));
        enviar(c, "maria", "tres", Duration.ofSeconds(2));
        assertEquals(2, mensajes().marcarLeidos(c.id(), "maria", Datos.AHORA.plusSeconds(30)));
        assertEquals(0, mensajes().marcarLeidos(c.id(), "maria", Datos.AHORA.plusSeconds(60)));
    }

    @Test
    @DisplayName("El adjunto de la imagen se conserva al guardar y al listar")
    void conservaElAdjunto() {
        Conversacion c = hilo("ana", "maria");
        String url = "/api/fotos/3f1c0000-0000-0000-0000-000000000000.png";

        Mensaje guardado = mensajes().guardar(Mensaje.nuevo(c.id(), "ana", "", url, Datos.AHORA));

        assertEquals(url, guardado.adjunto());
        assertEquals("", guardado.cuerpo());
        assertEquals(url, mensajes().listar(c.id()).get(0).adjunto());
        assertEquals("Imagen", mensajes().listar(c.id()).get(0).resumen());
    }

    @Test
    @DisplayName("El total pendiente suma todos los hilos de la persona")
    void totalPendienteDeLaPersona() {
        Conversacion primero = hilo("ana", "maria");
        Conversacion segundo = hilo("pedro", "maria");
        enviar(primero, "ana", "uno", Duration.ZERO);
        enviar(segundo, "pedro", "dos", Duration.ofSeconds(1));
        assertEquals(2, mensajes().contarSinLeerDe("maria"));
        assertEquals(0, mensajes().contarSinLeerDe("ana"));
    }

    @Test
    @DisplayName("La vista previa de la bandeja es el último mensaje de cada hilo")
    void ultimoMensajeDeCadaHilo() {
        Conversacion uno = hilo("ana", "maria");
        Conversacion dos = hilo("pedro", "maria");
        enviar(uno, "ana", "viejo", Duration.ZERO);
        enviar(uno, "maria", "nuevo", Duration.ofSeconds(5));
        enviar(dos, "pedro", "otro", Duration.ofSeconds(1));

        Map<Long, Mensaje> ultimos = mensajes().ultimosDe(List.of(uno.id(), dos.id()));
        assertEquals("nuevo", ultimos.get(uno.id()).cuerpo());
        assertEquals("otro", ultimos.get(dos.id()).cuerpo());
        assertTrue(mensajes().ultimosDe(List.of()).isEmpty());
    }

    @Test
    @DisplayName("Los pendientes por hilo vienen agrupados y solo de los que tienen algo")
    void pendientesPorHilo() {
        Conversacion uno = hilo("ana", "maria");
        Conversacion dos = hilo("pedro", "maria");
        enviar(uno, "ana", "a", Duration.ZERO);
        enviar(uno, "ana", "b", Duration.ofSeconds(1));
        enviar(dos, "pedro", "c", Duration.ofSeconds(2));

        Map<Long, Long> deMaria = mensajes().contarSinLeerPorHilo(List.of(uno.id(), dos.id()), "maria");
        assertEquals(2L, deMaria.get(uno.id()));
        assertEquals(1L, deMaria.get(dos.id()));

        // El puerto cuenta lo que no escribió el lector; quién participa lo decide quien llama.
        // En su propio hilo Ana escribió todo, así que no tiene nada pendiente.
        Map<Long, Long> deAna = mensajes().contarSinLeerPorHilo(List.of(uno.id(), dos.id()), "ana");
        assertFalse(deAna.containsKey(uno.id()));
        assertEquals(1L, deAna.get(dos.id()));
    }
}
