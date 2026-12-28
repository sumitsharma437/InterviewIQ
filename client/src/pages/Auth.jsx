import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { motion as Motion } from 'motion/react'
import { ArrowLeft, ArrowRight, AudioLines, BarChart3, Mic, Sparkles } from 'lucide-react'
import { FcGoogle } from 'react-icons/fc'
import { signInWithPopup } from 'firebase/auth'
import axios from 'axios'
import { auth, provider } from '../utils/firebase'
import { ServerUrl } from '../utils/api'
import { setUserData } from '../redux/userSlice'
import { Brand, Notice, Spinner, ThemeToggle } from '../components/ui'

export default function Auth({ isModel = false }) {
  const dispatch = useDispatch()
  const { userData } = useSelector(state => state.user)
  const [authLoading, setAuthLoading] = useState(null)
  const [authError, setAuthError] = useState('')
  const showDemoLogin = import.meta.env.VITE_DEMO_AUTH_ENABLED === 'true'

  const handleGoogleAuth = async () => {
    try {
      setAuthError('')
      setAuthLoading('google')
      if (!auth) throw new Error('Google sign-in is not configured for this deployment.')
      const response = await signInWithPopup(auth, provider)
      const idToken = await response.user.getIdToken()
      const result = await axios.post(ServerUrl + '/api/auth/google', { idToken }, { withCredentials: true })
      dispatch(setUserData(result.data))
    } catch (error) {
      setAuthError(error.code === 'auth/popup-closed-by-user'
        ? 'The Google sign-in window was closed. Try again when you’re ready.'
        : error.response?.data?.message || error.message || 'Google sign-in couldn’t finish. Please try again.')
    } finally {
      setAuthLoading(null)
    }
  }

  const handleDemoAuth = async () => {
    try {
      setAuthError('')
      setAuthLoading('demo')
      const result = await axios.post(ServerUrl + '/api/auth/demo', {}, { withCredentials: true })
      dispatch(setUserData(result.data))
    } catch (error) {
      setAuthError(error.response?.data?.message || 'Demo sign-in couldn’t finish. Please try again.')
    } finally {
      setAuthLoading(null)
    }
  }

  const form = <Motion.div className="auth-form" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.24 }}>
    <span className="feature-icon"><Sparkles size={23} /></span>
    <h1 id="sign-in-title">Sign in to InterviewIQ</h1>
    <p>Start a mock interview, review your feedback, and pick up where you left off.</p>
    <Notice>{authError}</Notice>
    {userData && !isModel && <Link to="/" className="button button-primary auth-continue">Continue as {userData.name} <ArrowRight size={17} /></Link>}
    <div className="auth-actions">
      <button type="button" className="button button-secondary" onClick={handleGoogleAuth} disabled={Boolean(authLoading)}>
        {authLoading === 'google' ? <Spinner /> : <FcGoogle size={21} />}{authLoading === 'google' ? 'Signing in…' : 'Continue with Google'}
      </button>
      {showDemoLogin && <>
        <div className="form-divider"><span />or<span /></div>
        <button type="button" className="button button-primary" onClick={handleDemoAuth} disabled={Boolean(authLoading)}>
          {authLoading === 'demo' ? <Spinner /> : <Sparkles size={18} />}{authLoading === 'demo' ? 'Signing in…' : 'Instant Demo Login (1-Click)'}
        </button>
      </>}
    </div>
  </Motion.div>

  if (isModel) return form

  return <div className="auth-page">
    <header className="auth-header site-width"><Brand /><ThemeToggle /></header>
    <main className="auth-layout site-width">
      <section className="auth-story" aria-label="About InterviewIQ">
        <div className="auth-orbit" aria-hidden="true"><AudioLines size={62} strokeWidth={1.4} /></div>
        <h2>Find your voice before the interview.</h2>
        <div className="auth-benefits"><span><Mic size={17} /> Voice practice</span><span><BarChart3 size={17} /> Detailed feedback</span></div>
      </section>
      <div className="auth-form-wrap panel"><Link className="back-link" to="/"><ArrowLeft size={15} /> Back to home</Link>{form}</div>
    </main>
  </div>
}
