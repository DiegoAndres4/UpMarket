import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import ConfirmaCorreo from './pages/ConfirmaCorreo'
import Conversaciones from './pages/Conversaciones'
import Detalle from './pages/Detalle'
import Formulario from './pages/Formulario'
import Inicio from './pages/Inicio'
import Interesados from './pages/Interesados'
import Login from './pages/Login'
import MisPublicaciones from './pages/MisPublicaciones'
import Pago from './pages/Pago'
import Perfil from './pages/Perfil'
import Recuperar from './pages/Recuperar'
import Registro from './pages/Registro'
import Restablecer from './pages/Restablecer'
import Vendedor from './pages/Vendedor'
import Verificar from './pages/Verificar'

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Inicio />} />
          <Route path="login" element={<Login />} />
          <Route path="registro" element={<Registro />} />
          <Route path="recuperar" element={<Recuperar />} />
          <Route path="restablecer" element={<Restablecer />} />
          <Route path="confirma-tu-correo" element={<ConfirmaCorreo />} />
          <Route path="verificar" element={<Verificar />} />

          <Route path="publicar" element={<Formulario />} />
          <Route path="mias" element={<MisPublicaciones />} />
          <Route path="perfil" element={<Perfil />} />
          <Route path="mensajes" element={<Conversaciones />} />
          <Route path="mensajes/:id" element={<Conversaciones />} />
          <Route path="p/:id" element={<Detalle />} />
          <Route path="editar/:id" element={<Formulario />} />
          <Route path="pagar/:id" element={<Pago />} />
          <Route path="vendedor/:usuario" element={<Vendedor />} />
          <Route path="interesados/:id" element={<Interesados />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  )
}
