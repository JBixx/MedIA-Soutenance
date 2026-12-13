import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@/styles/globals.css'
import '@/styles/design-system.css'
import { APP_CONFIG } from '@/constants/config'
import App from './App.tsx'
import HospitalApp from './HospitalApp.tsx'

// Thème par espace : bleu pour les médecins (et l'admin), vert pour les établissements.
document.documentElement.dataset.surface = APP_CONFIG.APP_SURFACE

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {APP_CONFIG.APP_SURFACE === 'hospital' ? <HospitalApp /> : <App />}
  </StrictMode>,
)
