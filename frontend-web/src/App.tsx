import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import ConfirmaCorreo from './pages/ConfirmaCorreo'
import Detalle from './pages/Detalle'
import Formulario from './pages/Formulario'
import Hilo from './pages/Hilo'
import Inicio from './pages/Inicio'
import Interesados from './pages/Interesados'
import Mensajes from './pages/Mensajes'
import Login from './pages/Login'
import MisPublicaciones from './pages/MisPublicaciones'
import Pago from './pages/Pago'
import { Pendiente } from './pages/Pendiente'
import Registro from './pages/Registro'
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
          <Route path="confirma-tu-correo" element={<ConfirmaCorreo />} />
          <Route path="verificar" element={<Verificar />} />

          <Route path="publicar" element={<Formulario />} />
          <Route path="mias" element={<MisPublicaciones />} />
          <Route path="perfil" element={<Pendiente titulo="Mi perfil" />} />
          <Route path="mensajes" element={<Mensajes />} />
          <Route path="mensajes/:id" element={<Hilo />} />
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
