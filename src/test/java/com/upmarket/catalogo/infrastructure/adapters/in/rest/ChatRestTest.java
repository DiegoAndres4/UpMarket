package com.upmarket.catalogo.infrastructure.adapters.in.rest;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import java.time.Duration;
import java.time.Instant;
import java.util.Date;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/**
 * El chat por HTTP, donde vive el riesgo: quién puede leer y escribir. Las pruebas de servicio cubren
 * la regla; estas cubren la puerta (401/403 reales) y que un cuerpo de error no filtre contenido.
 * El secreto es solo de pruebas; cada prueba usa personas propias para no depender del orden.
 */
@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = {
        "seguridad.jwt.secret-base64=Lu7e1SCfczRWZpilqgAQVZqNiJopaxOzxiu9UaLENKGTeGeBtIyfpBegmsIKQS3D6pmEiahNszQXjzxmhjabaw==",
        "fotos.directorio=target/fotos-chat-prueba"})
class ChatRestTest {

    private static final String SECRETO = "Lu7e1SCfczRWZpilqgAQVZqNiJopaxOzxiu9UaLENKGTeGeBtIyfpBegmsIKQS3D6pmEiahNszQXjzxmhjabaw==";
    private static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0};
    private static final AtomicInteger SECUENCIA = new AtomicInteger(0);

    @Autowired
    private MockMvc mvc;

    private String token(String usuario) {
        Instant ahora = Instant.now();
        return Jwts.builder().subject(usuario).claim("uid", 99).claim("roles", List.of("USER"))
                .issuedAt(Date.from(ahora)).expiration(Date.from(ahora.plus(Duration.ofHours(1))))
                .signWith(Keys.hmacShaKeyFor(Decoders.BASE64.decode(SECRETO)), Jwts.SIG.HS384).compact();
    }

    private MockHttpServletRequestBuilder con(MockHttpServletRequestBuilder peticion, String token, String json) {
        MockHttpServletRequestBuilder b = peticion.header("Authorization", "Bearer " + token);
        return json == null ? b : b.contentType(MediaType.APPLICATION_JSON).content(json);
    }

    private String unico(String base) {
        return base + SECUENCIA.incrementAndGet();
    }

    /** Publica como {@code quien}, paga la tarifa y devuelve el id de la publicación. */
    private long publicar(String quien) throws Exception {
        String cuerpo = mvc.perform(con(post("/api/publicaciones"), token(quien),
                        "{\"titulo\":\"" + unico("Aviso ") + "\",\"descripcion\":\"Descripción de prueba\","
                                + "\"precio\":\"50000\",\"estado\":\"usado\",\"categoria\":\"Tecnología\","
                                + "\"fotos\":[{\"url\":\"https://archivos.example/a.jpg\",\"tipo\":\"image/jpeg\","
                                + "\"tamanoBytes\":200000}],\"whatsapp\":\"3001234567\","
                                + "\"correo\":\"vendedor@correo.com\"}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        long id = ((Number) JsonPath.read(cuerpo, "$.id")).longValue();
        mvc.perform(con(post("/api/publicaciones/" + id + "/pago"), token(quien), null))
                .andExpect(status().isOk());
        return id;
    }

    /** El comprador abre el hilo por la vía normal; devuelve su id. */
    private long abrirComoComprador(long publicacionId, String comprador) throws Exception {
        MvcResult r = mvc.perform(con(post("/api/publicaciones/" + publicacionId + "/conversacion"),
                        token(comprador), null))
                .andExpect(status().isOk()).andReturn();
        return ((Number) JsonPath.read(r.getResponse().getContentAsString(), "$.id")).longValue();
    }

    @Test
    @DisplayName("Ninguna ruta del chat responde sin token")
    void lasRutasDelChatExigenToken() throws Exception {
        mvc.perform(get("/api/conversaciones")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/conversaciones/no-leidos")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/conversaciones/1/mensajes")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/conversaciones/1/mensajes").contentType(MediaType.APPLICATION_JSON)
                .content("{\"cuerpo\":\"hola\"}")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/conversaciones/1/leido")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/publicaciones/1/conversacion")).andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("Un tercero autenticado recibe 403 y el error no repite el mensaje")
    void unTerceroNoLeeElHilo() throws Exception {
        String vendedor = unico("vendedor"), comprador = unico("comprador"), tercero = unico("tercero");
        long aviso = publicar(vendedor);
        long hilo = abrirComoComprador(aviso, comprador);
        String secreto = "texto que no debe filtrarse " + unico("s");
        mvc.perform(con(post("/api/conversaciones/" + hilo + "/mensajes"), token(comprador),
                "{\"cuerpo\":\"" + secreto + "\"}")).andExpect(status().isOk());

        mvc.perform(con(get("/api/conversaciones/" + hilo + "/mensajes"), token(tercero), null))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.mensaje").value("No participas en esta conversación"));
        mvc.perform(con(post("/api/conversaciones/" + hilo + "/mensajes"), token(tercero),
                "{\"cuerpo\":\"intruso\"}")).andExpect(status().isForbidden());
        mvc.perform(con(post("/api/conversaciones/" + hilo + "/leido"), token(tercero), null))
                .andExpect(status().isForbidden());

        // La bandeja del tercero no incluye el hilo ajeno.
        String bandeja = mvc.perform(con(get("/api/conversaciones"), token(tercero), null))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        assertFalse(bandeja.contains(secreto), "la bandeja ajena no debe traer contenido de otro hilo");
    }

    @Test
    @DisplayName("El comprador no puede abrir por la vía del vendedor")
    void elCompradorNoUsaLaViaDelVendedor() throws Exception {
        String vendedor = unico("vendedor"), comprador = unico("comprador");
        long aviso = publicar(vendedor);
        abrirComoComprador(aviso, comprador);

        mvc.perform(con(post("/api/publicaciones/" + aviso + "/conversacion"), token(comprador),
                        "{\"interes\":1}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.mensaje")
                        .value("Solo el vendedor puede escribir a los interesados de su publicación"));
    }

    @Test
    @DisplayName("Un mensaje de más de 2000 caracteres se rechaza con un 400 explicativo")
    void mensajeDemasiadoLargoEs400() throws Exception {
        String vendedor = unico("vendedor"), comprador = unico("comprador");
        long aviso = publicar(vendedor);
        long hilo = abrirComoComprador(aviso, comprador);

        mvc.perform(con(post("/api/conversaciones/" + hilo + "/mensajes"), token(comprador),
                        "{\"cuerpo\":\"" + "a".repeat(2001) + "\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.mensaje").value("El mensaje no puede superar los 2000 caracteres"));
        mvc.perform(con(post("/api/conversaciones/" + hilo + "/mensajes"), token(comprador),
                "{\"cuerpo\":\"" + "a".repeat(2000) + "\"}")).andExpect(status().isOk());
    }

    @Test
    @DisplayName("Una imagen subida por quien escribe se envía como mensaje y la ve el otro")
    void mensajeConImagen() throws Exception {
        String vendedor = unico("vendedor"), comprador = unico("comprador");
        long aviso = publicar(vendedor);
        long hilo = abrirComoComprador(aviso, comprador);

        var subida = mvc.perform(multipart("/api/fotos")
                        .file(new MockMultipartFile("archivo", "chat.png", "image/png", PNG))
                        .header("Authorization", "Bearer " + token(comprador)))
                .andExpect(status().isCreated()).andReturn();
        String url = JsonPath.read(subida.getResponse().getContentAsString(), "$.url");

        mvc.perform(con(post("/api/conversaciones/" + hilo + "/mensajes"), token(comprador),
                        "{\"cuerpo\":\"\",\"adjunto\":\"" + url + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cuerpo").value(""))
                .andExpect(jsonPath("$.adjunto").value(url));

        mvc.perform(con(get("/api/conversaciones/" + hilo + "/mensajes"), token(vendedor), null))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].adjunto").value(url));
    }

    @Test
    @DisplayName("Una imagen ajena o no registrada se rechaza con un 400 explicativo")
    void adjuntoNoRegistradoEs400() throws Exception {
        String vendedor = unico("vendedor"), comprador = unico("comprador");
        long aviso = publicar(vendedor);
        long hilo = abrirComoComprador(aviso, comprador);

        mvc.perform(con(post("/api/conversaciones/" + hilo + "/mensajes"), token(comprador),
                        "{\"cuerpo\":\"\",\"adjunto\":\"/api/fotos/00000000-0000-0000-0000-000000000000.png\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.mensaje").value("La imagen no está registrada para esta cuenta"));
    }

    @Test
    @DisplayName("Sin texto ni imagen el mensaje no se envía")
    void mensajeSinContenidoEs400() throws Exception {
        String vendedor = unico("vendedor"), comprador = unico("comprador");
        long aviso = publicar(vendedor);
        long hilo = abrirComoComprador(aviso, comprador);

        mvc.perform(con(post("/api/conversaciones/" + hilo + "/mensajes"), token(comprador),
                        "{\"cuerpo\":\"   \"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.mensaje").value("El mensaje no puede estar vacío"));
    }

    @Test
    @DisplayName("El hilo no expone el usuario del otro participante")
    void elHiloNoExponeElUsuarioDelOtro() throws Exception {
        String vendedor = unico("vendedor") + "@correo.example";
        String comprador = unico("comprador") + "@correo.example";
        long aviso = publicar(vendedor);
        long hilo = abrirComoComprador(aviso, comprador);
        mvc.perform(con(post("/api/conversaciones/" + hilo + "/mensajes"), token(comprador),
                "{\"cuerpo\":\"¿Sigue disponible?\"}")).andExpect(status().isOk());

        String delVendedor = mvc.perform(con(get("/api/conversaciones/" + hilo + "/mensajes"),
                        token(vendedor), null))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        assertFalse(delVendedor.contains(comprador), "el vendedor no debe recibir el correo del comprador");
        assertFalse(delVendedor.contains("autor"), "el mensaje no lleva el usuario del autor");

        String deLaBandeja = mvc.perform(con(get("/api/conversaciones"), token(vendedor), null))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        // La bandeja sí incluye el identificador del interlocutor: es con lo que el nombre enlaza a su perfil.
        assertTrue(deLaBandeja.contains(comprador),
                "la bandeja incluye el usuario del interlocutor para enlazar a su perfil");
    }

    @Test
    @DisplayName("Al borrar la publicación el hilo se conserva (es por pareja de personas)")
    void borrarLaPublicacionConservaElHilo() throws Exception {
        String vendedor = unico("vendedor"), comprador = unico("comprador");
        long aviso = publicar(vendedor);
        long hilo = abrirComoComprador(aviso, comprador);
        mvc.perform(con(post("/api/conversaciones/" + hilo + "/mensajes"), token(comprador),
                "{\"cuerpo\":\"hola\"}")).andExpect(status().isOk());

        mvc.perform(con(delete("/api/publicaciones/" + aviso), token(vendedor), null))
                .andExpect(status().is2xxSuccessful());

        // El chat no depende de la publicación: sigue accesible para ambos.
        mvc.perform(con(get("/api/conversaciones/" + hilo + "/mensajes"), token(comprador), null))
                .andExpect(status().isOk());
    }

    private static void assertEqualsNoHilo(String bandeja, long hilo) {
        List<Number> ids = JsonPath.read(bandeja, "$[*].id");
        assertFalse(ids.stream().anyMatch(i -> i.longValue() == hilo),
                "el hilo huérfano no debe quedar en la bandeja");
    }
}
