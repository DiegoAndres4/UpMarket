package com.upmarket.catalogo.application;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.upmarket.catalogo.application.port.in.ConversacionVista;
import com.upmarket.catalogo.application.port.in.MensajeVista;
import com.upmarket.catalogo.application.port.in.command.EnviarMensajeCommand;
import com.upmarket.catalogo.domain.exception.AccesoDenegadoException;
import com.upmarket.catalogo.domain.exception.ConversacionNoEncontradaException;
import com.upmarket.catalogo.domain.exception.EstadoInvalidoException;
import com.upmarket.catalogo.domain.exception.ValorInvalidoException;
import com.upmarket.catalogo.domain.model.Actor;
import com.upmarket.catalogo.domain.model.Publicacion;
import com.upmarket.catalogo.testsupport.Datos;
import java.time.Duration;
import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class ChatServiceTest {

    private final Escenario e = new Escenario();

    private final Actor maria = Datos.estudiante("maria");
    private final Actor ana = Datos.estudiante("ana");
    private final Actor pedro = Datos.estudiante("pedro");

    /** Identificador de la solicitud de contacto de Ana, que es lo que ve el vendedor. */
    private long interesIdDe(Publicacion aviso) {
        return e.interesados.listar(aviso.getId()).get(0).id();
    }

    private Publicacion avisoDeMaria() {
        return e.publicar("maria", "Calculadora científica", "Casio fx-991, casi nueva", "50000", "Tecnología");
    }

    @Test
    @DisplayName("El comprador abre el hilo y su interés queda registrado")
    void compradorAbreYRegistraInteres() {
        Publicacion aviso = avisoDeMaria();

        ConversacionVista hilo = e.chatService.abrir(ana, aviso.getId());

        assertEquals("maria", hilo.interlocutor());
        assertEquals("", hilo.ultimoMensaje());
        assertEquals(1, e.interesados.listar(aviso.getId()).size());
    }

    @Test
    @DisplayName("Abrir dos veces el mismo aviso devuelve el mismo hilo, no uno nuevo")
    void abrirEsIdempotente() {
        Publicacion aviso = avisoDeMaria();

        ConversacionVista primera = e.chatService.abrir(ana, aviso.getId());
        ConversacionVista segunda = e.chatService.abrir(ana, aviso.getId());

        assertEquals(primera.id(), segunda.id());
        assertEquals(1, e.interesados.listar(aviso.getId()).size());
    }

    @Test
    @DisplayName("El vendedor abre el hilo con alguien que ya mostró interés")
    void vendedorAbreConInteresado() {
        Publicacion aviso = avisoDeMaria();
        e.publicacionService.contacto(ana, aviso.getId());

        ConversacionVista hilo = e.chatService.abrirCon(maria, aviso.getId(), interesIdDe(aviso));

        assertEquals("ana", hilo.interlocutor());
    }

    @Test
    @DisplayName("Dos publicaciones del mismo vendedor comparten un solo hilo con el comprador")
    void unSoloHiloPorPareja() {
        Publicacion calculadora = e.publicar("maria", "Calculadora", "Casio fx-991", "50000", "Tecnología");
        Publicacion monitor = e.publicar("maria", "Monitor", "LG de 24 pulgadas", "400000", "Tecnología");

        ConversacionVista porCalculadora = e.chatService.abrir(ana, calculadora.getId());
        ConversacionVista porMonitor = e.chatService.abrir(ana, monitor.getId());

        assertEquals(porCalculadora.id(), porMonitor.id());
    }

    @Test
    @DisplayName("El vendedor no puede escribirle a quien nunca mostró interés")
    void vendedorSoloEscribeAInteresados() {
        Publicacion aviso = avisoDeMaria();

        // Sin solicitud previa no hay identificador de interés que usar: la única vía es un id ajeno.
        assertThrows(AccesoDenegadoException.class, () -> e.chatService.abrirCon(maria, aviso.getId(), 999));
        assertThrows(ValorInvalidoException.class, () -> e.chatService.abrirCon(maria, aviso.getId(), 0));
    }

    @Test
    @DisplayName("Un tercero autenticado no puede leer, escribir ni marcar leído un hilo ajeno")
    void terceroNoEntraEnElHilo() {
        Publicacion aviso = avisoDeMaria();
        ConversacionVista hilo = e.chatService.abrir(ana, aviso.getId());
        e.chatService.enviar(ana, hilo.id(), new EnviarMensajeCommand("¿Sigue disponible?"));

        assertThrows(AccesoDenegadoException.class, () -> e.chatService.mensajes(pedro, hilo.id(), 0));
        assertThrows(AccesoDenegadoException.class,
                () -> e.chatService.enviar(pedro, hilo.id(), new EnviarMensajeCommand("Hola")));
        assertThrows(AccesoDenegadoException.class, () -> e.chatService.marcarLeido(pedro, hilo.id()));
    }

    @Test
    @DisplayName("Enviar mueve el hilo a la bandeja del otro y le suma un pendiente")
    void enviarLlegaAlOtro() {
        Publicacion aviso = avisoDeMaria();
        ConversacionVista hilo = e.chatService.abrir(ana, aviso.getId());

        MensajeVista enviado = e.chatService.enviar(ana, hilo.id(), new EnviarMensajeCommand("  ¿Sigue disponible?  "));

        assertTrue(enviado.mio());
        assertEquals("¿Sigue disponible?", enviado.cuerpo());
        assertFalse(enviado.leido());

        List<ConversacionVista> bandejaDeMaria = e.chatService.bandeja(maria);
        assertEquals(1, bandejaDeMaria.size());
        assertEquals("¿Sigue disponible?", bandejaDeMaria.get(0).ultimoMensaje());
        assertEquals(1, bandejaDeMaria.get(0).sinLeer());
        assertEquals(0, e.chatService.bandeja(ana).get(0).sinLeer());
    }

    @Test
    @DisplayName("Cada mensaje avisa por push al interlocutor con el nombre del autor")
    void enviarAvisaPorPush() {
        Publicacion aviso = avisoDeMaria();
        ConversacionVista hilo = e.chatService.abrir(ana, aviso.getId());
        e.notificadorPush.avisos.clear();

        e.chatService.enviar(ana, hilo.id(), new EnviarMensajeCommand("Hola"));

        assertEquals(1, e.notificadorPush.avisos.size());
        var avisoPush = e.notificadorPush.avisos.get(0);
        assertEquals("maria", avisoPush.destino());
        assertEquals("ana", avisoPush.mensaje().autor());
        assertEquals("Hola", avisoPush.mensaje().cuerpo());
        assertEquals(hilo.id(), avisoPush.mensaje().conversacionId());
    }

    @Test
    @DisplayName("Un aviso push roto no impide guardar ni devolver el mensaje")
    void pushRotoNoRompeElMensaje() {
        Publicacion aviso = avisoDeMaria();
        ConversacionVista hilo = e.chatService.abrir(ana, aviso.getId());
        e.notificadorPush.fallar = true;

        MensajeVista enviado = e.chatService.enviar(ana, hilo.id(), new EnviarMensajeCommand("Hola"));

        assertEquals("Hola", enviado.cuerpo());
        assertEquals(1, e.chatService.mensajes(ana, hilo.id(), 0).size());
    }

    @Test
    @DisplayName("La bandeja no lista hilos vacíos y ordena por el último mensaje")
    void bandejaOrdenadaYSinHilosVacios() {
        Publicacion calculadora = e.publicar("maria", "Calculadora científica", "Casio", "50000", "Tecnología");
        Publicacion monitor = e.publicar("maria", "Monitor LG", "24 pulgadas", "400000", "Tecnología");

        ConversacionVista conAna = e.chatService.abrir(ana, calculadora.getId());
        e.chatService.enviar(ana, conAna.id(), new EnviarMensajeCommand("primero"));
        e.pasar(Duration.ofMinutes(5));
        ConversacionVista conPedro = e.chatService.abrir(pedro, monitor.getId());
        e.chatService.enviar(pedro, conPedro.id(), new EnviarMensajeCommand("segundo"));
        // Un hilo abierto y todavía vacío no tiene nada que leer: no aparece.
        e.chatService.abrir(Datos.estudiante("luis"), calculadora.getId());

        List<ConversacionVista> bandeja = e.chatService.bandeja(maria);

        assertEquals(2, bandeja.size());
        assertEquals(conPedro.id(), bandeja.get(0).id());
        assertEquals(conAna.id(), bandeja.get(1).id());
    }

    @Test
    @DisplayName("Marcar leído baja el pendiente de quien lee, no el del otro")
    void marcarLeidoEsDeQuienLee() {
        Publicacion aviso = avisoDeMaria();
        ConversacionVista hilo = e.chatService.abrir(ana, aviso.getId());
        e.chatService.enviar(ana, hilo.id(), new EnviarMensajeCommand("¿Sigue disponible?"));
        e.chatService.enviar(maria, hilo.id(), new EnviarMensajeCommand("Sí, claro"));

        assertEquals(1, e.chatService.sinLeer(maria));
        assertEquals(1, e.chatService.marcarLeido(maria, hilo.id()));
        assertEquals(0, e.chatService.sinLeer(maria));
        assertEquals(1, e.chatService.sinLeer(ana));
    }

    @Test
    @DisplayName("No se abre un hilo sobre un aviso que ya se vendió")
    void avisoVendidoNoAbreHilo() {
        Publicacion aviso = avisoDeMaria();
        e.publicacionService.marcarVendida(maria, aviso.getId());

        // Misma precondición que «Contactar al vendedor»: un aviso vendido ya no recibe consultas.
        assertThrows(EstadoInvalidoException.class, () -> e.chatService.abrir(ana, aviso.getId()));
    }

    @Test
    @DisplayName("Un mensaje puede ser solo una imagen ya subida por quien escribe")
    void mensajeSoloImagen() {
        Publicacion aviso = avisoDeMaria();
        ConversacionVista hilo = e.chatService.abrir(ana, aviso.getId());
        String url = "/api/fotos/foto-de-ana.png";
        e.fotosPermitidas.add(url);

        MensajeVista enviado = e.chatService.enviar(ana, hilo.id(), new EnviarMensajeCommand("", url));

        assertEquals(url, enviado.adjunto());
        assertEquals("", enviado.cuerpo());
        assertEquals("Imagen", e.chatService.bandeja(maria).get(0).ultimoMensaje());
    }

    @Test
    @DisplayName("No se puede adjuntar una imagen que no subió quien escribe")
    void adjuntoAjeno() {
        Publicacion aviso = avisoDeMaria();
        ConversacionVista hilo = e.chatService.abrir(ana, aviso.getId());

        assertThrows(ValorInvalidoException.class,
                () -> e.chatService.enviar(ana, hilo.id(),
                        new EnviarMensajeCommand("", "/api/fotos/de-otra-cuenta.png")));
    }

    @Test
    @DisplayName("Un mensaje vacío no se envía")
    void cuerpoObligatorio() {
        Publicacion aviso = avisoDeMaria();
        ConversacionVista hilo = e.chatService.abrir(ana, aviso.getId());

        assertThrows(ValorInvalidoException.class,
                () -> e.chatService.enviar(ana, hilo.id(), new EnviarMensajeCommand("   ")));
        assertThrows(ValorInvalidoException.class,
                () -> e.chatService.enviar(ana, hilo.id(), new EnviarMensajeCommand(null)));
    }

    @Test
    @DisplayName("Un hilo que no existe no se puede leer ni usar para escribir")
    void hiloInexistente() {
        assertThrows(ConversacionNoEncontradaException.class, () -> e.chatService.mensajes(ana, 999, 0));
        assertThrows(ConversacionNoEncontradaException.class,
                () -> e.chatService.enviar(ana, 999, new EnviarMensajeCommand("hola")));
    }

    @Test
    @DisplayName("La bandeja marca en línea al interlocutor cuyo último latido tiene menos de un minuto")
    void interlocutorEnLinea() {
        Publicacion aviso = avisoDeMaria();
        ConversacionVista hilo = e.chatService.abrir(ana, aviso.getId());
        e.chatService.enviar(ana, hilo.id(), new EnviarMensajeCommand("Hola"));

        e.presencia.marcar("maria", e.reloj.instant());

        ConversacionVista vista = e.chatService.bandeja(ana).get(0);
        assertTrue(vista.interlocutorEnLinea());
        assertEquals(e.reloj.instant(), vista.interlocutorUltimaConexion());
    }

    @Test
    @DisplayName("Pasado el minuto sin latido deja de estar en línea, pero se conserva la última conexión")
    void presenciaVence() {
        Publicacion aviso = avisoDeMaria();
        ConversacionVista hilo = e.chatService.abrir(ana, aviso.getId());
        e.chatService.enviar(ana, hilo.id(), new EnviarMensajeCommand("Hola"));
        e.presencia.marcar("maria", e.reloj.instant());

        e.pasar(Duration.ofSeconds(61));

        ConversacionVista vista = e.chatService.bandeja(ana).get(0);
        assertFalse(vista.interlocutorEnLinea());
        assertEquals(e.reloj.instant().minusSeconds(61), vista.interlocutorUltimaConexion());
    }

    @Test
    @DisplayName("Quien nunca latió aparece desconectado y sin última conexión")
    void sinPresencia() {
        Publicacion aviso = avisoDeMaria();
        ConversacionVista hilo = e.chatService.abrir(ana, aviso.getId());
        e.chatService.enviar(ana, hilo.id(), new EnviarMensajeCommand("Hola"));

        ConversacionVista vista = e.chatService.bandeja(ana).get(0);
        assertFalse(vista.interlocutorEnLinea());
        assertNull(vista.interlocutorUltimaConexion());
    }
}
