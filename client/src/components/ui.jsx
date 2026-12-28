import { useEffect, useRef, useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import { Activity, ArrowLeft, CircleAlert, LoaderCircle, Moon, Sun, X } from 'lucide-react'

const themeKey = 'interviewiq_theme'
const systemTheme = window.matchMedia('(prefers-color-scheme: dark)')
const themeEvent = 'interviewiq:theme'

function getTheme() {
  const saved = localStorage.getItem(themeKey)
  if (saved === 'light' || saved === 'dark') return saved
  return systemTheme.matches ? 'dark' : 'light'
}

function subscribeTheme(update) {
  window.addEventListener(themeEvent, update)
  window.addEventListener('storage', update)
  systemTheme.addEventListener('change', update)
  return () => {
    window.removeEventListener(themeEvent, update)
    window.removeEventListener('storage', update)
    systemTheme.removeEventListener('change', update)
  }
}

export function Theme({ children }) {
  const theme = useSyncExternalStore(subscribeTheme, getTheme)
  useEffect(() => { document.documentElement.dataset.theme = theme }, [theme])
  return children
}

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribeTheme, getTheme)
  const next = theme === 'dark' ? 'light' : 'dark'
  const Icon = theme === 'dark' ? Sun : Moon
  return (
    <button className="icon-button" type="button" aria-label={`Switch to ${next} mode`} title={`Switch to ${next} mode`} onClick={() => {
      localStorage.setItem(themeKey, next)
      window.dispatchEvent(new Event(themeEvent))
    }}><Icon size={18} /></button>
  )
}

export function Brand({ className = '' }) {
  return <Link to="/" className={`brand ${className}`} aria-label="InterviewIQ home"><span className="brand-mark"><Activity size={20} strokeWidth={2.5} /></span><span>Interview<span className="brand-iq">IQ</span></span></Link>
}

export function PageHeading({ title, description, back, action }) {
  return <header className="page-heading">
    {back && <Link className="back-link" to={back.to}><ArrowLeft size={15} />{back.label}</Link>}
    <div className="page-heading-row">
      <div><h1>{title}</h1>{description && <p>{description}</p>}</div>
      {action}
    </div>
  </header>
}

export function Notice({ children }) {
  if (!children) return null
  return <div className="notice" role="alert"><CircleAlert size={19} /><span>{children}</span></div>
}

export function EmptyState({ icon, title, description, action }) {
  const Icon = icon
  return <div className="panel empty-state"><span className="feature-icon"><Icon size={24} /></span><h2>{title}</h2><p>{description}</p>{action}</div>
}

export function LoadingCards({ label, count = 3 }) {
  return <div className="loading-stack" role="status" aria-label={label}>
    {Array.from({ length: count }, (_, index) => <div key={index} className="panel skeleton-card" aria-hidden="true"><i /><i /><i /></div>)}
  </div>
}

export function Spinner() {
  return <LoaderCircle size={17} className="spinner" aria-hidden="true" />
}

export function Modal({ children, label, onClose }) {
  const ref = useRef(null)
  useEffect(() => {
    const dialog = ref.current
    const previousFocus = document.activeElement
    dialog.showModal()
    return () => {
      dialog.close()
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus()
    }
  }, [])

  return <dialog className="modal" ref={ref} aria-labelledby={label} onCancel={event => { event.preventDefault(); onClose() }}>
    <button className="icon-button modal-close" type="button" aria-label="Close sign-in" onClick={onClose}><X size={19} /></button>
    {children}
  </dialog>
}
