import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '@fontsource-variable/onest'
import './index.css'
import { COVER_FALLBACK } from './utils/image'
import App from './App.tsx'
import { AuthProvider } from './context/AuthContext'
import { LanguageProvider } from './context/LanguageContext'

// Якщо обкладинка не завантажилась, показуємо нейтральну заглушку замість «битої» картинки
window.addEventListener('error', (e) => {
  const img = e.target
  if (img instanceof HTMLImageElement && !img.src.startsWith('data:')) img.src = COVER_FALLBACK
}, true)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <LanguageProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </LanguageProvider>
    </BrowserRouter>
  </StrictMode>,
)
