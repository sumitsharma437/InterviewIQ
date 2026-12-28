import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { BrowserRouter } from 'react-router-dom'
import { Provider } from 'react-redux'
import store from './redux/store.js'
import { MotionConfig } from 'motion/react'
import { Theme } from './components/ui.jsx'
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
    <Provider store={store}>
      <Theme>
        <MotionConfig reducedMotion="user"><App /></MotionConfig>
      </Theme>
    </Provider>
    </BrowserRouter>
  </StrictMode>,
)
