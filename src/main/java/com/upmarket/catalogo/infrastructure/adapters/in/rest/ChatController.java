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

    public record AbrirRequest(String interesado) { }

    public record EnviarRequest(String cuerpo) { }

    public record MensajeResponse(long id, String autor, boolean mio, String cuerpo, Instant enviadoEn,
                                  boolean leido) {
        static MensajeResponse de(MensajeVista vista) {
            return new MensajeResponse(vista.id(), vista.autor(), vista.mio(), vista.cuerpo(),
                    vista.enviadoEn(), vista.leido());
        }
    }

    public record ConversacionResponse(long id, long publicacionId, String tituloPublicacion, String interlocutor,
                                       String ultimoMensaje, Instant ultimaVez, long sinLeer) {
        static ConversacionResponse de(ConversacionVista vista) {
            return new ConversacionResponse(vista.id(), vista.publicacionId(), vista.tituloPublicacion(),
                    vista.interlocutor(), vista.ultimoMensaje(), vista.ultimaVez(), vista.sinLeer());
        }
    }

    public record MarcadosResponse(int marcados) { }

    public record PendientesResponse(long total) { }

    /** Sin cuerpo, abre (o retoma) el hilo propio como comprador; con «interesado», escribe el vendedor. */
    @PostMapping("/api/publicaciones/{id}/conversacion")
    public ConversacionResponse abrir(@PathVariable long id,
                                      @RequestBody(required = false) AbrirRequest peticion) {
        Actor actor = ActorActual.obtener();
        boolean comoVendedor = peticion != null && peticion.interesado() != null
                && !peticion.interesado().isBlank();
        return ConversacionResponse.de(comoVendedor
                ? chat.abrirCon(actor, id, peticion.interesado())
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
                chat.enviar(ActorActual.obtener(), id, new EnviarMensajeCommand(peticion.cuerpo())));
    }

    @PostMapping("/api/conversaciones/{id}/leido")
    public MarcadosResponse leido(@PathVariable long id) {
        return new MarcadosResponse(chat.marcarLeido(ActorActual.obtener(), id));
    }
}
