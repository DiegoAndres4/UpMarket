package com.upmarket.catalogo.application.service;

import com.upmarket.catalogo.application.port.in.ChatUseCase;
import com.upmarket.catalogo.application.port.in.ConversacionVista;
import com.upmarket.catalogo.application.port.in.MensajeVista;
import com.upmarket.catalogo.application.port.in.PublicacionUseCase;
import com.upmarket.catalogo.application.port.in.command.EnviarMensajeCommand;
import com.upmarket.catalogo.application.port.out.ConversacionRepositoryPort;
import com.upmarket.catalogo.application.port.out.InteresRepositoryPort;
import com.upmarket.catalogo.application.port.out.MensajeRepositoryPort;
import com.upmarket.catalogo.application.port.out.PerfilPublicoPort;
import com.upmarket.catalogo.application.port.out.PublicacionRepositoryPort;
import com.upmarket.catalogo.application.port.out.TransaccionPort;
import com.upmarket.catalogo.domain.exception.AccesoDenegadoException;
import com.upmarket.catalogo.domain.exception.ConversacionNoEncontradaException;
import com.upmarket.catalogo.domain.exception.ValorInvalidoException;
import com.upmarket.catalogo.domain.model.Actor;
import com.upmarket.catalogo.domain.model.Conversacion;
import com.upmarket.catalogo.domain.model.Mensaje;
import com.upmarket.catalogo.domain.model.Publicacion;
import com.upmarket.catalogo.domain.service.PoliticaChat;
import java.time.Clock;
import java.util.List;
import java.util.Map;

/**
 * Casos de uso del chat. Mismo orden que en publicaciones: datos (400) -> existencia (404) -> permiso
 * (403). Los permisos los decide {@link PoliticaChat}; aquí solo se comprueba el interés, que es un
 * dato guardado y no una regla del dominio.
 */
public class ChatService implements ChatUseCase {

    /** La bandeja no crece sin límite: se muestran los hilos más recientes. */
    private static final int MAX_BANDEJA = 50;

    private static final String AVISO_NO_DISPONIBLE = "Aviso no disponible";

    private final ConversacionRepositoryPort conversaciones;
    private final MensajeRepositoryPort mensajes;
    private final PublicacionRepositoryPort publicaciones;
    private final InteresRepositoryPort interesados;
    private final PublicacionUseCase casosDePublicacion;
    private final PerfilPublicoPort perfiles;
    private final TransaccionPort transaccion;
    private final Clock reloj;
    private final PoliticaChat politica;

    public ChatService(ConversacionRepositoryPort conversaciones, MensajeRepositoryPort mensajes,
                       PublicacionRepositoryPort publicaciones, InteresRepositoryPort interesados,
                       PublicacionUseCase casosDePublicacion, PerfilPublicoPort perfiles,
                       TransaccionPort transaccion, Clock reloj, PoliticaChat politica) {
        this.conversaciones = conversaciones;
        this.mensajes = mensajes;
        this.publicaciones = publicaciones;
        this.interesados = interesados;
        this.casosDePublicacion = casosDePublicacion;
        this.perfiles = perfiles;
        this.transaccion = transaccion;
        this.reloj = reloj;
        this.politica = politica;
    }

    @Override
    public ConversacionVista abrir(Actor actor, long publicacionId) {
        Publicacion publicacion = casosDePublicacion.visible(actor, publicacionId);
        politica.asegurarCompradorInicia(publicacion, actor);
        // Pedir el contacto exige que el aviso siga disponible: el chat hereda esa misma precondición.
        publicacion.contactoDisponible();
        return transaccion.ejecutar(() -> {
            interesados.registrar(publicacionId, actor.username(), reloj.instant());
            return vista(abrirHilo(publicacion, actor.username()), actor.username());
        });
    }

    @Override
    public ConversacionVista abrirCon(Actor actor, long publicacionId, long interesId) {
        if (interesId <= 0) {
            throw new ValorInvalidoException("Indica a qué interesado le escribes");
        }
        Publicacion publicacion = casosDePublicacion.visible(actor, publicacionId);
        politica.asegurarSoloVendedor(publicacion, actor);
        return transaccion.ejecutar(() -> {
            // El interés es la prueba: sin solicitud previa no hay conversación para ningún lado.
            String comprador = interesados.usuarioDelInteres(publicacionId, interesId)
                    .orElseThrow(() -> new AccesoDenegadoException(
                            "Esa persona no mostró interés en tu publicación"));
            politica.asegurarVendedorInicia(publicacion, actor, comprador);
            return vista(abrirHilo(publicacion, comprador), actor.username());
        });
    }

    @Override
    public List<ConversacionVista> bandeja(Actor actor) {
        return transaccion.ejecutar(() -> {
            List<Conversacion> todos = conversaciones.listarConMensajes(actor.username());
            List<Conversacion> recientes = todos.size() > MAX_BANDEJA ? todos.subList(0, MAX_BANDEJA) : todos;
            if (recientes.isEmpty()) {
                return List.of();
            }
            List<Long> ids = recientes.stream().map(Conversacion::id).toList();
            // Tres consultas en total, no una por fila: última vista previa, pendientes y nombres.
            Map<Long, Mensaje> ultimos = mensajes.ultimosDe(ids);
            Map<Long, Long> pendientes = mensajes.contarSinLeerPorHilo(ids, actor.username());
            Map<String, String> nombres = perfiles.nombres(recientes.stream()
                    .map(c -> c.interlocutorDe(actor.username()))
                    .distinct()
                    .toList());
            return recientes.stream()
                    .map(c -> deBandeja(c, actor.username(), ultimos, pendientes, nombres))
                    .toList();
        });
    }

    @Override
    public List<MensajeVista> mensajes(Actor actor, long conversacionId, long despuesDeId) {
        return transaccion.ejecutar(() -> {
            politica.asegurarParticipa(cargar(conversacionId), actor);
            return mensajes.listarDesde(conversacionId, Math.max(0, despuesDeId)).stream()
                    .map(m -> vistaMensaje(m, actor.username()))
                    .toList();
        });
    }

    @Override
    public MensajeVista enviar(Actor actor, long conversacionId, EnviarMensajeCommand comando) {
        if (comando == null) {
            throw new ValorInvalidoException("El mensaje es obligatorio");
        }
        return transaccion.ejecutar(() -> {
            Conversacion conversacion = cargar(conversacionId);
            politica.asegurarParticipa(conversacion, actor);
            Mensaje guardado = mensajes.guardar(
                    Mensaje.nuevo(conversacionId, actor.username(), comando.cuerpo(), reloj.instant()));
            conversaciones.guardar(conversacion.conUltimoMensaje(guardado.enviadoEn()));
            return vistaMensaje(guardado, actor.username());
        });
    }

    @Override
    public int marcarLeido(Actor actor, long conversacionId) {
        return transaccion.ejecutar(() -> {
            politica.asegurarParticipa(cargar(conversacionId), actor);
            return mensajes.marcarLeidos(conversacionId, actor.username(), reloj.instant());
        });
    }

    @Override
    public long sinLeer(Actor actor) {
        return transaccion.ejecutar(() -> mensajes.contarSinLeerDe(actor.username()));
    }

    private Conversacion abrirHilo(Publicacion publicacion, String comprador) {
        return conversaciones.buscarPorPublicacionYComprador(publicacion.getId(), comprador)
                .orElseGet(() -> conversaciones.guardar(Conversacion.abrir(publicacion.getId(), comprador,
                        publicacion.getVendedor(), reloj.instant())));
    }

    private Conversacion cargar(long conversacionId) {
        return conversaciones.buscar(conversacionId)
                .orElseThrow(() -> new ConversacionNoEncontradaException(conversacionId));
    }

    /** Vista de un hilo suelto: la que devuelve abrir o abrirCon. */
    private ConversacionVista vista(Conversacion conversacion, String usuario) {
        List<Long> ids = List.of(conversacion.id());
        return deBandeja(conversacion, usuario, mensajes.ultimosDe(ids),
                mensajes.contarSinLeerPorHilo(ids, usuario), nombresDe(conversacion, usuario));
    }

    private Map<String, String> nombresDe(Conversacion conversacion, String usuario) {
        return perfiles.nombres(List.of(conversacion.interlocutorDe(usuario)));
    }

    private ConversacionVista deBandeja(Conversacion conversacion, String usuario, Map<Long, Mensaje> ultimos,
                                        Map<Long, Long> pendientes, Map<String, String> nombres) {
        String interlocutor = conversacion.interlocutorDe(usuario);
        Mensaje ultimo = ultimos.get(conversacion.id());
        return new ConversacionVista(
                conversacion.id(),
                conversacion.publicacionId(),
                tituloDe(conversacion.publicacionId()),
                nombres.getOrDefault(interlocutor, interlocutor),
                ultimo == null ? "" : ultimo.cuerpo(),
                ultimo == null ? conversacion.creadaEn() : ultimo.enviadoEn(),
                pendientes.getOrDefault(conversacion.id(), 0L));
    }

    private String tituloDe(long publicacionId) {
        return publicaciones.buscarPorId(publicacionId).map(Publicacion::getTitulo).orElse(AVISO_NO_DISPONIBLE);
    }

    private static MensajeVista vistaMensaje(Mensaje mensaje, String usuario) {
        return new MensajeVista(mensaje.id(), mensaje.esDe(usuario), mensaje.cuerpo(),
                mensaje.enviadoEn(), mensaje.leidoEn() != null);
    }
}
