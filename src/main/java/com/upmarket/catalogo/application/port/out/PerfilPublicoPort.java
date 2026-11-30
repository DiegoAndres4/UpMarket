package com.upmarket.catalogo.application.port.out;

import java.util.Collection;
import java.util.Map;

/** Datos visibles de los perfiles, para mostrar a las personas sin acoplar el chat a su persistencia. */
public interface PerfilPublicoPort {

    Map<String, String> nombres(Collection<String> usuarios);

    /** Foto visible de cada perfil. Solo incluye a quienes tienen foto; el resto se pinta con su inicial. */
    Map<String, String> fotos(Collection<String> usuarios);
}
