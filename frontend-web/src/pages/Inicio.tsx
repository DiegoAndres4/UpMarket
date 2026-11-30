import { leerSesion } from '../lib/api'
import Catalogo from './Catalogo'
import Landing from './Landing'

/** Raíz `#/`: landing si no hay sesión, catálogo si la hay. */
export default function Inicio() {
  return leerSesion() ? <Catalogo /> : <Landing />
}
