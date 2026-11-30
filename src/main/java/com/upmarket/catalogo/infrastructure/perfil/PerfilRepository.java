package com.upmarket.catalogo.infrastructure.perfil;

import java.util.Collection;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PerfilRepository extends JpaRepository<Perfil, String> {

    boolean existsByUsuarioAndEliminadaTrue(String usuario);

    boolean existsByTelefonoIn(Collection<String> telefonos);
}
