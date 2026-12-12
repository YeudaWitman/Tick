import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './i18n'
import { Gate } from './Gate'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Gate />
  </StrictMode>,
)
