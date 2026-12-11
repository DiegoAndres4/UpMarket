import { useState } from 'react'
import { PanelAcceso, ReenviarCorreo } from '../components/acceso'
import { Icono, ICONO_SOBRE } from '../components/Icono'
import {
  consumirCorreoRecienEnviado,
  leerCorreoPendiente,
  olvidarCorreoPendiente,
} from '../lib/sesion'

export default function ConfirmaCorreo() {
  const pendiente = leerCorreoPendiente()
  const [correo, setCorreo] = useState('')
  const [iniciarEspera] = useState(() => consumirCorreoRecienEnviado())

  return (
    <PanelAcceso>
      <span className="acceso__icono">
        <Icono d={ICONO_SOBRE} tamano={32} />
      </span>
      <h1>Confirma tu correo</h1>
      <p className="acceso__sub">
        {pendiente
          ? 'Te enviamos un enlace a ' +
            pendiente +
            '. Ábrelo para activar tu cuenta y poder ingresar.'
          : 'Escribe tu correo y te enviamos un enlace. Ábrelo para activar tu cuenta y poder ingresar.'}
      </p>
      <ul className="acceso__pistas">
        <li>Revisa también la carpeta de spam o promociones.</li>
        <li>El enlace vence en 24 horas.</li>
        <li>Si no te llegó, puedes pedir uno nuevo.</li>
      </ul>
      {!pendiente && (
        <>
          <label htmlFor="correo-pendiente">Tu correo</label>
          <input
            id="correo-pendiente"
            type="email"
            inputMode="email"
            autoCapitalize="none"
            spellCheck={false}
            autoComplete="username"
            maxLength={120}
            placeholder="tucorreo@unipamplona.edu.co"
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
          />
        </>
      )}
      <ReenviarCorreo
        obtenerCorreo={() => pendiente || correo}
        esCampo={!pendiente}
        mensajeExito="Te enviamos un enlace nuevo."
        iniciarEspera={iniciarEspera}
      />
      <p className="acceso__pie">
        <a href="#/login">Ir a ingresar</a> ·{' '}
        <a href="#/registro" onClick={() => olvidarCorreoPendiente()}>
          Usar otra cuenta
        </a>
      </p>
    </PanelAcceso>
  )
}
