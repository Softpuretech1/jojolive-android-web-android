import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { registerSW } from 'virtual:pwa-register'
import { PermissionsProvider } from './context/PermissionsContext'
import './index.css'
import App from './App'

// Register service worker
registerSW({ immediate: true })

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <PermissionsProvider>
      <App />
    </PermissionsProvider>
  </BrowserRouter>
)