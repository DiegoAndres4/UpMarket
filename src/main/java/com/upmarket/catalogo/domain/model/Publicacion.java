package com.upmarket.catalogo.domain.model;

import com.upmarket.catalogo.domain.exception.EstadoInvalidoException;
import com.upmarket.catalogo.domain.exception.ValorInvalidoException;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * Publicación de un artículo. Entidad con comportamiento: cambia solo mediante sus métodos y cada uno defiende su regla.
 * El vendedor es el usuario de la sesión: nunca se recibe como dato.
 */
public class Publicacion {

    private final Long id;
    private String titulo;
    private String descripcion;
    private BigDecimal precio;
    private EstadoArticulo estadoArticulo;
    private String categoria;                  // nombre de la categoría
    private final List<Foto> fotos;
    private final Contacto contacto;
    private final String vendedor;
    private final Instant publicadaEn;
    private EstadoPublicacion estado;
    private Instant vendidaEn;
    private EstadoPago estadoPago;
    private long vistas;
    private Instant archivadaEn;
    private String ordenPaypal;

    private Publicacion(Long id, String titulo, String descripcion, BigDecimal precio, EstadoArticulo estadoArticulo,
                        String categoria, List<Foto> fotos, Contacto contacto, String vendedor, Instant publicadaEn,
                        EstadoPublicacion estado, Instant vendidaEn, EstadoPago estadoPago, long vistas,
                        Instant archivadaEn, String ordenPaypal) {
        this.id = id;
        this.titulo = titulo;
        this.descripcion = descripcion;
        this.precio = precio;
        this.estadoArticulo = estadoArticulo;
        this.categoria = categoria;
        this.fotos = new ArrayList<>(fotos);
        this.contacto = contacto;
        this.vendedor = vendedor;
        this.publicadaEn = publicadaEn;
        this.estado = estado;
        this.vendidaEn = vendidaEn;
        this.estadoPago = estadoPago;
        this.vistas = vistas;
        this.archivadaEn = archivadaEn;
        this.ordenPaypal = ordenPaypal;
    }

    /** La publicación nace DISPONIBLE y pendiente de pago. {@code precio} llega como texto y se valida aquí. */
    public static Publicacion publicar(String titulo, String descripcion, String precio, EstadoArticulo estadoArticulo,
                                       Categoria categoria, List<Foto> fotos, Contacto contacto, String vendedor,
                                       Instant ahora) {
        validarTexto(titulo, descripcion);
        if (estadoArticulo == null || categoria == null || contacto == null) {
            throw new ValorInvalidoException("Estado, categoría y contacto son obligatorios");
        }
        if (vendedor == null || vendedor.isBlank()) {
            throw new ValorInvalidoException("No se pudo identificar al vendedor");
        }
        List<Foto> lista = fotos == null ? List.of() : fotos;
        if (lista.isEmpty()) {
            throw new ValorInvalidoException("Debes subir al menos una foto para publicar");
        }
        if (lista.size() > Foto.MAXIMO_POR_PUBLICACION) {
            throw new ValorInvalidoException(Foto.mensajeDeLimites());
        }
        return new Publicacion(null, titulo.trim(), descripcion.trim(), Precio.de(precio), estadoArticulo,
                categoria.getNombre(), lista, contacto, vendedor, ahora, EstadoPublicacion.DISPONIBLE, null,
                EstadoPago.PENDIENTE, 0L, null, null);
    }

    public static Publicacion reconstruir(Long id, String titulo, String descripcion, BigDecimal precio,
                                          EstadoArticulo estadoArticulo, String categoria, List<Foto> fotos,
                                          Contacto contacto, String vendedor, Instant publicadaEn,
                                          EstadoPublicacion estado, Instant vendidaEn, EstadoPago estadoPago,
                                          long vistas) {
        return reconstruir(id, titulo, descripcion, precio, estadoArticulo, categoria, fotos, contacto, vendedor,
                publicadaEn, estado, vendidaEn, estadoPago, vistas, null, null);
    }

    public static Publicacion reconstruir(Long id, String titulo, String descripcion, BigDecimal precio,
                                          EstadoArticulo estadoArticulo, String categoria, List<Foto> fotos,
                                          Contacto contacto, String vendedor, Instant publicadaEn,
                                          EstadoPublicacion estado, Instant vendidaEn, EstadoPago estadoPago,
                                          long vistas, Instant archivadaEn) {
        return reconstruir(id, titulo, descripcion, precio, estadoArticulo, categoria, fotos, contacto, vendedor,
                publicadaEn, estado, vendidaEn, estadoPago, vistas, archivadaEn, null);
    }

    public static Publicacion reconstruir(Long id, String titulo, String descripcion, BigDecimal precio,
                                          EstadoArticulo estadoArticulo, String categoria, List<Foto> fotos,
                                          Contacto contacto, String vendedor, Instant publicadaEn,
                                          EstadoPublicacion estado, Instant vendidaEn, EstadoPago estadoPago,
                                          long vistas, Instant archivadaEn, String ordenPaypal) {
        return new Publicacion(id, titulo, descripcion, precio, estadoArticulo, categoria, fotos, contacto, vendedor,
                publicadaEn, estado, vendidaEn, estadoPago, vistas, archivadaEn, ordenPaypal);
    }

    private static void validarTexto(String titulo, String descripcion) {
        if (titulo == null || titulo.trim().length() < 3 || titulo.trim().length() > 100) {
            throw new ValorInvalidoException("El título debe tener entre 3 y 100 caracteres");
        }
        if (descripcion == null || descripcion.trim().length() < 5 || descripcion.trim().length() > 2000) {
            throw new ValorInvalidoException("La descripción debe tener entre 5 y 2000 caracteres");
        }
    }

    /** Cambia los datos editables sin tocar las fotos. Una publicación vendida ya no se edita. */
    public void editar(String titulo, String descripcion, String precio, EstadoArticulo estadoArticulo, Categoria categoria) {
        editar(titulo, descripcion, precio, estadoArticulo, categoria, null);
    }

    /**
     * Cambia los datos editables. {@code fotos} null conserva las actuales; una lista vacía las quita todas.
     * Una publicación vendida ya no se edita.
     */
    public void editar(String titulo, String descripcion, String precio, EstadoArticulo estadoArticulo,
                       Categoria categoria, List<Foto> fotos) {
        if (estado == EstadoPublicacion.VENDIDA) {
            throw new EstadoInvalidoException("La publicación " + id + " ya fue vendida y no se puede editar");
        }
        validarTexto(titulo, descripcion);
        if (estadoArticulo == null || categoria == null) {
            throw new ValorInvalidoException("Estado y categoría son obligatorios");
        }
        BigDecimal nuevoPrecio = Precio.de(precio);
        if (fotos != null) {
            if (fotos.size() > Foto.MAXIMO_POR_PUBLICACION || fotos.stream().anyMatch(f -> f == null)) {
                throw new ValorInvalidoException(Foto.mensajeDeLimites());
            }
            this.fotos.clear();
            this.fotos.addAll(fotos);
        }
        this.titulo = titulo.trim();
        this.descripcion = descripcion.trim();
        this.precio = nuevoPrecio;
        this.estadoArticulo = estadoArticulo;
        this.categoria = categoria.getNombre();
    }

    public void marcarVendida(Instant ahora) {
        if (estado == EstadoPublicacion.VENDIDA) {
            throw new EstadoInvalidoException("La publicación " + id + " ya estaba vendida");
        }
        estado = EstadoPublicacion.VENDIDA;
        vendidaEn = ahora;
    }

    /** Entrega el contacto solo si la publicación sigue disponible. */
    public Contacto contactoDisponible() {
        if (estado == EstadoPublicacion.VENDIDA) {
            throw new EstadoInvalidoException("La publicación " + id + " ya fue vendida: no se puede contactar al vendedor");
        }
        return contacto;
    }

    /** El pago aprobado es lo que habilita la publicación en la vitrina pública. */
    public void activarPago() {
        if (estadoPago == EstadoPago.APROBADO) {
            throw new EstadoInvalidoException("La publicación " + id + " ya está pagada");
        }
        estadoPago = EstadoPago.APROBADO;
    }

    /**
     * Guarda el id de la última orden de PayPal del intento de pago. Sirve para recuperar un pago
     * que PayPal ya cobró aunque la captura no se haya podido confirmar.
     */
    public void registrarOrdenPaypal(String orderId) {
        if (orderId == null || orderId.isBlank()) {
            throw new ValorInvalidoException("El identificador de la orden de PayPal es obligatorio");
        }
        if (estaPagada()) {
            throw new EstadoInvalidoException("La publicación " + id + " ya está pagada");
        }
        this.ordenPaypal = orderId.trim();
    }

    public boolean estaDisponible() { return estado == EstadoPublicacion.DISPONIBLE; }

    public boolean estaPagada() { return estadoPago == EstadoPago.APROBADO; }

    /**
     * La cuenta del vendedor se eliminó: la publicación deja de ser visible, pero NO se borra para
     * conservar pagos, recibos y estadísticas. Es idempotente.
     */
    public void archivar(Instant ahora) {
        if (archivadaEn == null) {
            archivadaEn = ahora;
        }
    }

    public boolean estaArchivada() { return archivadaEn != null; }

    /** Texto ya normalizado sobre el que se busca: título y descripción, sin mayúsculas ni tildes. */
    public String textoBusqueda() { return Texto.normalizar(titulo + " " + descripcion); }

    public Long getId() { return id; }
    public String getTitulo() { return titulo; }
    public String getDescripcion() { return descripcion; }
    public BigDecimal getPrecio() { return precio; }
    public EstadoArticulo getEstadoArticulo() { return estadoArticulo; }
    public String getCategoria() { return categoria; }
    public List<Foto> getFotos() { return Collections.unmodifiableList(fotos); }
    /** Uso interno de persistencia: no se muestra al público. Para mostrarlo use {@link #contactoDisponible()}. */
    public Contacto getContacto() { return contacto; }
    public String getVendedor() { return vendedor; }
    public Instant getPublicadaEn() { return publicadaEn; }
    public EstadoPublicacion getEstado() { return estado; }
    public Instant getVendidaEn() { return vendidaEn; }
    public EstadoPago getEstadoPago() { return estadoPago; }
    public long getVistas() { return vistas; }
    public Instant getArchivadaEn() { return archivadaEn; }
    public String getOrdenPaypal() { return ordenPaypal; }
}
