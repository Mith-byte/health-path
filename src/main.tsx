import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode><App /></StrictMode>,
)

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const workerUrl = new URL('./sw.js', document.baseURI)
    void navigator.serviceWorker.register(workerUrl).catch(() => {
      // Uygulama, çevrim dışı destek kullanılamasa da çevrim içi çalışır.
    })
  })
}
