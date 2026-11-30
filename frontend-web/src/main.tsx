import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { iniciarTema } from './lib/tema'
import './styles.css'
import './index.css'

// El tema se aplica antes de montar React para evitar el primer pintado con el tema equivocado.
iniciarTema()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
