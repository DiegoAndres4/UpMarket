package com.upmarket.catalogo.application.service;

import com.upmarket.catalogo.application.port.in.ChatUseCase;
import com.upmarket.catalogo.application.port.in.ConversacionVista;
import com.upmarket.catalogo.application.port.in.MensajeVista;
import com.upmarket.catalogo.application.port.in.PublicacionUseCase;
import com.upmarket.catalogo.application.port.in.command.EnviarMensajeCommand;
import com.upmarket.catalogo.application.port.out.ConversacionRepositoryPort;
import com.upmarket.catalogo.application.port.out.GestionFotosPort;
import com.upmarket.catalogo.application.port.out.InteresRepositoryPort;
import com.upmarket.catalogo.application.port.out.MensajeRepositoryPort;
import com.upmarket.catalogo.application.port.out.MensajePush;
import com.upmarket.catalogo.application.port.out.NotificadorPushPort;
import com.upmarket.catalogo.application.port.out.PerfilPublicoPort;
import com.upmarket.catalogo.application.port.out.PresenciaPort;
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
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;

/**
 * Casos de uso del chat. El hilo es por pareja de personas (no por publicación): al contactar desde un
 * aviso se registra el interés y se abre/retoma el hilo con su vendedor. Los permisos los decide
 * {@link PoliticaChat}; aquí solo se comprueba el interés, que es un dato guardado.
 */
public class ChatService implements ChatUseCase {

    /** La bandeja no crece sin límite: se muestran los hilos más recientes. */
    private static final int MAX_BANDEJA = 50;

    /** Se considera en línea a quien latió en este margen: dos latidos de la interfaz (cada 30 s). */
    public static final Duration VENTANA_EN_LINEA = Duration.ofSeconds(60);

    private final ConversacionRepositoryPort conversaciones;
    private final MensajeRepositoryPort mensajes;
    private final InteresRepositoryPort interesados;
    private final PublicacionUseCase casosDePublicacion;
    private final PerfilPublicoPort perfiles;
    private final PresenciaPort presencia;
    private final NotificadorPushPort notificadorPush;
    private final GestionFotosPort gestionFotos;
    private final TransaccionPort transaccion;
    private final Clock reloj;
    private final PoliticaChat politica;

    public ChatService(ConversacionRepositoryPort conversaciones, MensajeRepositoryPort mensajes,
                       InteresRepositoryPort interesados, PublicacionUseCase casosDePublicacion,
                       PerfilPublicoPort perfiles, PresenciaPort presencia, NotificadorPushPort notificadorPush,
                       GestionFotosPort gestionFotos, TransaccionPort transaccion, Clock reloj,
                       PoliticaChat politica) {
        this.conversaciones = conversaciones;
        this.mensajes = mensajes;
        this.interesados = interesados;
        this.casosDePublicacion = casosDePublicacion;
        this.perfiles = perfiles;
        this.presencia = presencia;
        this.notificadorPush = notificadorPush;
        this.gestionFotos = gestionFotos;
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
            return vista(abrirHilo(actor.username(), publicacion.getVendedor()), actor.username());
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
            return vista(abrirHilo(comprador, actor.username()), actor.username());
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
            List<String> interlocutores = recientes.stream()
                    .map(c -> c.interlocutorDe(actor.username()))
                    .distinct()
                    .toList();
            Map<String, String> nombres = perfiles.nombres(interlocutores);
            Map<String, String> fotos = perfiles.fotos(interlocutores);
            Map<String, Instant> conexiones = presencia.ultimasConexiones(interlocutores);
            return recientes.stream()
                    .map(c -> deBandeja(c, actor.username(), ultimos, pendientes, nombres, fotos, conexiones))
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
            Mensaje nuevo = Mensaje.nuevo(conversacionId, actor.username(), comando.cuerpo(),
                    comando.adjunto(), reloj.instant());
            // El adjunto solo puede ser una foto propia y activa, igual que al publicar.
            if (!nuevo.adjunto().isEmpty()) {
                gestionFotos.verificarAdjunto(actor, nuevo.adjunto());
            }
            Mensaje guardado = mensajes.guardar(nuevo);
            conversaciones.guardar(conversacion.conUltimoMensaje(guardado.enviadoEn()));
            avisarAlInterlocutor(conversacion, actor.username(), guardado);
            return vistaMensaje(guardado, actor.username());
        });
    }

    /**
     * Avisa por push al otro participante. El nombre visible es el del autor; si el perfil aún no
     * tiene nombre, se usa el usuario. Un fallo del adaptador no debe afectar al mensaje ya guardado.
     */
    private void avisarAlInterlocutor(Conversacion conversacion, String autor, Mensaje mensaje) {
        try {
            String destino = conversacion.interlocutorDe(autor);
            String nombre = perfiles.nombres(List.of(autor)).getOrDefault(autor, autor);
            notificadorPush.notificarMensaje(destino,
                    new MensajePush(nombre, mensaje.resumen(), conversacion.id(), mensaje.enviadoEn()));
        } catch (RuntimeException e) {
            // El mensaje ya está guardado: un fallo del aviso nunca puede tumbarlo.
        }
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

    /** Abre o retoma el hilo de estas dos personas (en cualquier orden). */
    private Conversacion abrirHilo(String uno, String otro) {
        return conversaciones.buscarPorPar(uno, otro)
                .orElseGet(() -> conversaciones.guardar(Conversacion.abrir(uno, otro, reloj.instant())));
    }

    private Conversacion cargar(long conversacionId) {
        return conversaciones.buscar(conversacionId)
                .orElseThrow(() -> new ConversacionNoEncontradaException(conversacionId));
    }

    /** Vista de un hilo suelto: la que devuelve abrir o abrirCon. */
    private ConversacionVista vista(Conversacion conversacion, String usuario) {
        String interlocutor = conversacion.interlocutorDe(usuario);
        List<String> interlocutores = List.of(interlocutor);
        List<Long> ids = List.of(conversacion.id());
        return deBandeja(conversacion, usuario, mensajes.ultimosDe(ids),
                mensajes.contarSinLeerPorHilo(ids, usuario),
                perfiles.nombres(interlocutores), perfiles.fotos(interlocutores),
                presencia.ultimasConexiones(interlocutores));
    }

    private ConversacionVista deBandeja(Conversacion conversacion, String usuario, Map<Long, Mensaje> ultimos,
                                        Map<Long, Long> pendientes, Map<String, String> nombres,
                                        Map<String, String> fotos, Map<String, Instant> conexiones) {
        String interlocutor = conversacion.interlocutorDe(usuario);
        Mensaje ultimo = ultimos.get(conversacion.id());
        Instant ultimaConexion = conexiones.get(interlocutor);
        boolean enLinea = ultimaConexion != null
                && !ultimaConexion.plus(VENTANA_EN_LINEA).isBefore(reloj.instant());
        return new ConversacionVista(
                conversacion.id(),
                interlocutor,
                nombres.getOrDefault(interlocutor, interlocutor),
                fotos.get(interlocutor),
                ultimo == null ? "" : ultimo.resumen(),
                ultimo == null ? conversacion.creadaEn() : ultimo.enviadoEn(),
                pendientes.getOrDefault(conversacion.id(), 0L),
                enLinea,
                ultimaConexion);
    }

    private static MensajeVista vistaMensaje(Mensaje mensaje, String usuario) {
        return new MensajeVista(mensaje.id(), mensaje.esDe(usuario), mensaje.cuerpo(),
                mensaje.adjunto(), mensaje.enviadoEn(), mensaje.leidoEn() != null);
    }
}
