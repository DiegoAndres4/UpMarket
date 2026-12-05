package com.upmarket.catalogo.infrastructure.adapters.in.rest;

import com.upmarket.catalogo.application.port.in.ChatUseCase;
import com.upmarket.catalogo.application.port.in.ConversacionVista;
import com.upmarket.catalogo.application.port.in.MensajeVista;
import com.upmarket.catalogo.application.port.in.command.EnviarMensajeCommand;
import com.upmarket.catalogo.domain.model.Actor;
import java.time.Instant;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Chat interno entre comprador y vendedor. Solo traduce HTTP a casos de uso: quién puede leer y
 * escribir lo decide {@code PoliticaChat} en el dominio.
 */
@RestController
public class ChatController {

    private final ChatUseCase chat;

    public ChatController(ChatUseCase chat) {
        this.chat = chat;
    }

    public record AbrirRequest(Long interes) { }

    public record EnviarRequest(String cuerpo, String adjunto) { }

    /** Sin el usuario del autor: la interfaz solo necesita saber si el mensaje es propio. */
    public record MensajeResponse(long id, boolean mio, String cuerpo, String adjunto, Instant enviadoEn,
                                  boolean leido) {
        static MensajeResponse de(MensajeVista vista) {
            return new MensajeResponse(vista.id(), vista.mio(), vista.cuerpo(), vista.adjunto(),
                    vista.enviadoEn(), vista.leido());
        }
    }

    public record ConversacionResponse(long id, String interlocutorUsuario, String interlocutor,
                                       String interlocutorFoto, String ultimoMensaje,
                                       Instant ultimaVez, long sinLeer, boolean interlocutorEnLinea,
                                       Instant interlocutorUltimaConexion) {
        static ConversacionResponse de(ConversacionVista vista) {
            return new ConversacionResponse(vista.id(), vista.interlocutorUsuario(), vista.interlocutor(),
                    vista.interlocutorFoto(), vista.ultimoMensaje(), vista.ultimaVez(), vista.sinLeer(),
                    vista.interlocutorEnLinea(), vista.interlocutorUltimaConexion());
        }
    }

    public record MarcadosResponse(int marcados) { }

    public record PendientesResponse(long total) { }

    /** Sin cuerpo, abre (o retoma) el hilo propio como comprador; con «interesado», escribe el vendedor. */
    @PostMapping("/api/publicaciones/{id}/conversacion")
    public ConversacionResponse abrir(@PathVariable long id,
                                      @RequestBody(required = false) AbrirRequest peticion) {
        Actor actor = ActorActual.obtener();
        boolean comoVendedor = peticion != null && peticion.interes() != null;
        return ConversacionResponse.de(comoVendedor
                ? chat.abrirCon(actor, id, peticion.interes())
                : chat.abrir(actor, id));
    }

    @GetMapping("/api/conversaciones")
    public List<ConversacionResponse> bandeja() {
        return chat.bandeja(ActorActual.obtener()).stream().map(ConversacionResponse::de).toList();
    }

    @GetMapping("/api/conversaciones/no-leidos")
    public PendientesResponse pendientes() {
        return new PendientesResponse(chat.sinLeer(ActorActual.obtener()));
    }

    @GetMapping("/api/conversaciones/{id}/mensajes")
    public List<MensajeResponse> mensajes(@PathVariable long id,
                                          @RequestParam(name = "desde", defaultValue = "0") long desde) {
        return chat.mensajes(ActorActual.obtener(), id, desde).stream().map(MensajeResponse::de).toList();
    }

    @PostMapping("/api/conversaciones/{id}/mensajes")
    public MensajeResponse enviar(@PathVariable long id, @RequestBody EnviarRequest peticion) {
        return MensajeResponse.de(
                chat.enviar(ActorActual.obtener(), id,
                        new EnviarMensajeCommand(peticion.cuerpo(), peticion.adjunto())));
    }

    @PostMapping("/api/conversaciones/{id}/leido")
    public MarcadosResponse leido(@PathVariable long id) {
        return new MarcadosResponse(chat.marcarLeido(ActorActual.obtener(), id));
    }
}
