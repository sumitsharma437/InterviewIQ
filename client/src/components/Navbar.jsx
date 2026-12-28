import { useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { ArrowUpRight, ChevronDown, Coins, History, House, LogOut, Mic, UserRound, Wallet } from 'lucide-react'
import axios from 'axios'
import { ServerUrl } from '../utils/api'
import { setUserData } from '../redux/userSlice'
import AuthModel from './AuthModel'
import { Brand, ThemeToggle } from './ui'

const navigation = [
  { to: '/', label: 'Overview', icon: House },
  { to: '/interview', label: 'Practice', icon: Mic },
  { to: '/history', label: 'History', icon: History },
  { to: '/pricing', label: 'Credits', icon: Wallet },
]

export default function Navbar({ workspace = false, onRequestAuth }) {
  const { userData } = useSelector(state => state.user)
  const [popup, setPopup] = useState(null)
  const [showAuth, setShowAuth] = useState(false)
  const [logoutError, setLogoutError] = useState('')
  const actions = useRef(null)
  const creditButton = useRef(null)
  const accountButton = useRef(null)
  const navigate = useNavigate()
  const dispatch = useDispatch()

  useEffect(() => {
    if (!popup) return
    function onPointer(event) {
      if (!actions.current?.contains(event.target)) setPopup(null)
    }
    function onKey(event) {
      if (event.key !== 'Escape') return
      setPopup(null)
      const button = popup === 'credits' ? creditButton : accountButton
      button.current?.focus()
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [popup])

  function openAuth() {
    if (onRequestAuth) onRequestAuth()
    else setShowAuth(true)
  }

  function toggle(next) {
    if (!userData) { openAuth(); return }
    setPopup(previous => previous === next ? null : next)
  }

  const handleLogout = async () => {
    setLogoutError('')
    try {
      await axios.post(ServerUrl + '/api/auth/logout', {}, { withCredentials: true })
      dispatch(setUserData(null))
      setPopup(null)
      setLogoutError('')
      navigate('/')
    } catch {
      setLogoutError('We couldn’t sign you out. Please try again.')
    }
  }

  return <>
    <header className={`topbar ${workspace ? 'topbar-workspace' : ''}`}>
      <div className="topbar-inner">
        <Brand />
        {!workspace && <nav className="marketing-nav" aria-label="Main navigation">
          <a href="#how-it-works">How it works</a>
          <a href="#features">Features</a>
          <Link to="/pricing">Pricing</Link>
        </nav>}
        <div className="topbar-actions" ref={actions}>
          <ThemeToggle />
          <button type="button" className="credit-pill" aria-label={`Credits balance: ${userData?.credits || 0}`} aria-expanded={popup === 'credits'} aria-controls={popup === 'credits' ? 'credit-popover' : undefined} ref={creditButton} onClick={() => toggle('credits')}>
            <Coins size={16} /><span>{userData?.credits || 0}</span><span className="credit-word">credits</span>
          </button>
          {popup === 'credits' && <section className="popover credit-popover" id="credit-popover" aria-label="Credits">
            <strong>{userData?.credits || 0} credits available</strong>
            <p>Top up your balance to keep practicing.</p>
            <Link className="button button-primary" to="/pricing" onClick={() => setPopup(null)}>Buy more credits <ArrowUpRight size={15} /></Link>
          </section>}
          <button type="button" className={`account-toggle ${userData ? 'account-signed-in' : ''}`} aria-label={userData ? 'Account menu' : 'Sign in'} aria-expanded={popup === 'account'} aria-controls={popup === 'account' ? 'account-popover' : undefined} ref={accountButton} onClick={() => toggle('account')}>
            {userData ? <><span className="avatar">{userData.name?.slice(0, 1).toUpperCase() || <UserRound size={16} />}</span><ChevronDown size={14} className="account-chevron" /></> : <><UserRound size={17} /><span className="sign-in-word">Sign in</span></>}
          </button>
          {popup === 'account' && <section className="popover account-popover" id="account-popover" aria-label="Account">
            <div className="account-details"><strong>{userData?.name}</strong>{userData?.email && <span>{userData.email}</span>}</div>
            {logoutError && <p className="logout-error" role="alert">{logoutError}</p>}
            <Link to="/history" onClick={() => setPopup(null)}><History size={16} />Interview History</Link>
            <button type="button" onClick={handleLogout}><LogOut size={16} />Log out</button>
          </section>}
        </div>
      </div>
    </header>
    {showAuth && <AuthModel onClose={() => setShowAuth(false)} />}
  </>
}

export function WorkspaceNav() {
  return <aside className="workspace-sidebar">
    <nav aria-label="Workspace navigation">
      {navigation.map(({ to, label, icon }) => {
        const Icon = icon
        return <NavLink key={to} to={to} end={to === '/'} className="workspace-link"><Icon size={18} /><span>{label}</span></NavLink>
      })}
    </nav>
  </aside>
}
