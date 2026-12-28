import { createElement, useState } from 'react'
import { useSelector } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import { motion as Motion } from 'motion/react'
import { Activity, ArrowDown, ArrowRight, AudioLines, BarChart3, BriefcaseBusiness, Clock3, CodeXml, Coins, FileDown, FileText, History, Mic, Sparkles, UsersRound } from 'lucide-react'
import Navbar from '../components/Navbar'
import AuthModel from '../components/AuthModel'
import Footer from '../components/Footer'

const stages = [
  { icon: BriefcaseBusiness, title: 'Set your focus', description: 'Choose a role and experience level to tailor the difficulty.' },
  { icon: Mic, title: 'Practice out loud', description: 'Answer five role-specific questions by voice or typing.' },
  { icon: BarChart3, title: 'Review your performance', description: 'Practice under a timer, then see where your answers can improve.' },
]

const capabilities = [
  { icon: Activity, title: 'AI answer evaluation', description: 'See how your answers score on communication, technical accuracy, and confidence.' },
  { icon: FileText, title: 'Résumé-based practice', description: 'Upload a PDF résumé for questions about your own projects and skills.' },
  { icon: FileDown, title: 'Downloadable reports', description: 'Save a PDF with your scores, question feedback, and advice.' },
  { icon: History, title: 'Interview history', description: 'Revisit past interviews and review the score trend across each session.' },
]

const modes = [
  { icon: CodeXml, title: 'Technical', description: 'Practice deeper questions tailored to your role.' },
  { icon: UsersRound, title: 'HR', description: 'Rehearse behavioral questions and work on your delivery.' },
  { icon: AudioLines, title: 'Confidence score', description: 'Review your confidence score alongside communication and correctness.' },
  { icon: Coins, title: 'Practice credits', description: 'Top up when you’re ready for more sessions.' },
]

const waveform = [12, 19, 31, 22, 45, 62, 37, 71, 96, 60, 37, 70, 54, 34, 74, 104, 66, 44, 80, 116, 84, 54, 97, 71, 40, 58, 85, 60, 34, 51, 70, 45, 27, 36, 16]

function VoicePanel() {
  return <div className="voice-panel">
    <div className="voice-panel-top"><span><span className="voice-dot" />Interview room</span><AudioLines size={18} /></div>
    <div className="voice-visual" aria-hidden="true">
      <div className="voice-wave">{waveform.map((height, index) => <i key={index} style={{ '--wave-height': height + 'px' }} />)}</div>
      <div className="voice-visual-label"><span /><span>Voice interview</span><span /></div>
    </div>
    <div className="voice-panel-bottom">
      <div><Clock3 size={17} /><span>Timed practice</span></div>
      <div><Sparkles size={17} /><span>AI feedback</span></div>
    </div>
  </div>
}

export default function Home() {
  const { userData } = useSelector(state => state.user)
  const [showAuth, setShowAuth] = useState(false)
  const navigate = useNavigate()
  function open(path) {
    if (userData) navigate(path)
    else setShowAuth(true)
  }

  return <div className="home">
    <a href="#main-content" className="skip-link">Skip to content</a>
    <Navbar onRequestAuth={() => setShowAuth(true)} />
    <main id="main-content" tabIndex={-1}>
      <section className="home-hero">
        <div className="site-width hero-layout">
          <Motion.div className="hero-copy" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.38 }}>
            <span className="hero-kicker"><Sparkles size={15} /> AI interview practice</span>
            <h1>Interview with <em>confidence.</em></h1>
            <p>Practice for the role you want with a voice-based AI interviewer. Answer five timed questions and get feedback on every response.</p>
            <div className="hero-actions">
              <button className="button button-primary" type="button" onClick={() => open('/interview')}>Start Interview <ArrowRight size={18} /></button>
              <button className="button button-secondary" type="button" onClick={() => open('/history')}><History size={17} /> View History</button>
            </div>
          </Motion.div>
          <Motion.div className="hero-voice" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: 0.08 }}><VoicePanel /></Motion.div>
        </div>
      </section>

      <section className="site-width home-section" id="how-it-works" aria-labelledby="workflow-title">
        <div className="home-section-heading"><h2 id="workflow-title">How it works</h2><a href="#features" className="text-link">Explore features <ArrowDown size={16} /></a></div>
        <ol className="workflow-grid">
          {stages.map(({ icon, title, description }, index) => <li key={title} className="panel workflow-card">
            <div className="workflow-top"><span className="feature-icon">{createElement(icon, { size: 21 })}</span><span className="workflow-number">0{index + 1}</span></div>
            <h3>{title}</h3><p>{description}</p>
          </li>)}
        </ol>
      </section>

      <section className="feature-section" id="features" aria-labelledby="features-title">
        <div className="site-width home-section feature-layout">
          <header><h2 id="features-title">Know what to work on next</h2><p>Use feedback from each interview to focus your next round of practice.</p></header>
          <div className="capability-grid">
            {capabilities.map(({ icon, title, description }) => <article key={title} className="panel capability"><span className="feature-icon">{createElement(icon, { size: 20 })}</span><div><h3>{title}</h3><p>{description}</p></div></article>)}
          </div>
        </div>
      </section>

      <section className="site-width home-section" aria-labelledby="modes-title">
        <div className="home-section-heading"><h2 id="modes-title">Interview modes and tools</h2><Link className="text-link" to="/pricing">View pricing <ArrowRight size={16} /></Link></div>
        <div className="mode-grid">
          {modes.map(({ icon, title, description }) => <article className="panel capability" key={title}><span className="feature-icon">{createElement(icon, { size: 20 })}</span><div><h3>{title}</h3><p>{description}</p></div></article>)}
        </div>
      </section>
    </main>
    <Footer />
    {showAuth && <AuthModel onClose={() => setShowAuth(false)} />}
  </div>
}
