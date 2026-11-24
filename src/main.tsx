import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { App } from './app/App'
import './index.css'
import { persistentStorage } from './platform'
import { queue } from './pipeline/appQueue'

// Ask once per start; Chrome decides silently (usually granted for installed apps).
void persistentStorage.request()

// Resume photo jobs left over from the last session, and continue when the network returns.
void queue.kick()
window.addEventListener('online', () => void queue.kick())
// a network error can happen while the browser still claims to be online: retry when the app comes back to front
document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && void queue.kick())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
