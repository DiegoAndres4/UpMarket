package com.upmarket.catalogo.infrastructure.adapters.in.rest;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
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
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

/**
 * Presencia por HTTP: el latido es privado (exige token) y la bandeja del chat refleja si el
 * interlocutor latió hace menos de un minuto. Cada prueba usa personas propias por la base compartida.
 */
@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = {
        "seguridad.jwt.secret-base64=Lu7e1SCfczRWZpilqgAQVZqNiJopaxOzxiu9UaLENKGTeGeBtIyfpBegmsIKQS3D6pmEiahNszQXjzxmhjabaw=="})
class PresenciaRestTest {

    private static final String SECRETO = "Lu7e1SCfczRWZpilqgAQVZqNiJopaxOzxiu9UaLENKGTeGeBtIyfpBegmsIKQS3D6pmEiahNszQXjzxmhjabaw==";
    private static final AtomicInteger SECUENCIA = new AtomicInteger(0);

    @Autowired
    private MockMvc mvc;

    private String token(String usuario) {
        Instant ahora = Instant.now();
        return Jwts.builder().subject(usuario).claim("uid", 99).claim("roles", List.of("USER"))
                .issuedAt(Date.from(ahora)).expiration(Date.from(ahora.plus(Duration.ofHours(1))))
                .signWith(Keys.hmacShaKeyFor(Decoders.BASE64.decode(SECRETO)), Jwts.SIG.HS384).compact();
    }

    private String unico(String base) {
        return base + SECUENCIA.incrementAndGet();
    }

    /** Publica, paga, abre el hilo como comprador y envía un mensaje: la bandeja ya lo lista. */
    private void abrirHiloConMensaje(String vendedor, String comprador) throws Exception {
        String cuerpo = mvc.perform(post("/api/publicaciones").header("Authorization", "Bearer " + token(vendedor))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"titulo\":\"" + unico("Aviso ") + "\",\"descripcion\":\"Descripción de prueba\","
                                + "\"precio\":\"50000\",\"estado\":\"usado\",\"categoria\":\"Tecnología\","
                                + "\"fotos\":[{\"url\":\"https://archivos.example/a.jpg\",\"tipo\":\"image/jpeg\","
                                + "\"tamanoBytes\":200000}],\"whatsapp\":\"3001234567\","
                                + "\"correo\":\"vendedor@correo.com\"}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        long publicacionId = ((Number) JsonPath.read(cuerpo, "$.id")).longValue();
        mvc.perform(post("/api/publicaciones/" + publicacionId + "/pago")
                .header("Authorization", "Bearer " + token(vendedor))).andExpect(status().isOk());

        MvcResult abierto = mvc.perform(post("/api/publicaciones/" + publicacionId + "/conversacion")
                        .header("Authorization", "Bearer " + token(comprador)))
                .andExpect(status().isOk()).andReturn();
        long conversacionId = ((Number) JsonPath.read(abierto.getResponse().getContentAsString(), "$.id")).longValue();

        mvc.perform(post("/api/conversaciones/" + conversacionId + "/mensajes")
                        .header("Authorization", "Bearer " + token(comprador))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"cuerpo\":\"Hola\"}"))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("El latido exige token: sin sesión responde 401")
    void latidoPrivado() throws Exception {
        mvc.perform(post("/api/presencia")).andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("Con token, el latido se acepta sin cuerpo")
    void latidoAceptado() throws Exception {
        mvc.perform(post("/api/presencia").header("Authorization", "Bearer " + token(unico("latidor"))))
                .andExpect(status().isNoContent());
    }

    @Test
    @DisplayName("Tras el latido, la bandeja dice que el interlocutor está en línea y cuándo fue su última conexión")
    void bandejaMuestraEnLinea() throws Exception {
        String maria = unico("maria");
        String ana = unico("ana");
        abrirHiloConMensaje(maria, ana);

        mvc.perform(post("/api/presencia").header("Authorization", "Bearer " + token(maria)))
                .andExpect(status().isNoContent());

        mvc.perform(get("/api/conversaciones").header("Authorization", "Bearer " + token(ana)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.interlocutorUsuario == '" + maria + "')].interlocutorEnLinea")
                        .value(true))
                .andExpect(jsonPath("$[?(@.interlocutorUsuario == '" + maria + "')].interlocutorUltimaConexion")
                        .isNotEmpty());
    }

    @Test
    @DisplayName("Sin latido del interlocutor, la bandeja dice que no está en línea")
    void bandejaSinLatido() throws Exception {
        String maria = unico("maria");
        String ana = unico("ana");
        abrirHiloConMensaje(maria, ana);

        mvc.perform(get("/api/conversaciones").header("Authorization", "Bearer " + token(ana)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.interlocutorUsuario == '" + maria + "')].interlocutorEnLinea")
                        .value(false))
                .andExpect(jsonPath("$[?(@.interlocutorUsuario == '" + maria + "')].interlocutorUltimaConexion")
                        .value(contains(nullValue())));
    }
}
