import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import MapViewer from './MapViewer.jsx'

// ?explore opens the map explorer (any year's map, no game) instead of the game; ?viewer is its old name.
const params = new URLSearchParams(location.search)
const viewer = params.has('explore') || params.has('viewer')

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {viewer ? <MapViewer /> : <App />}
  </StrictMode>,
)
