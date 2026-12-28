import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CalendarDays, ChevronRight, CircleAlert, History, Mic } from 'lucide-react'
import axios from 'axios'
import { isSignedOut, ServerUrl } from '../utils/api'
import Workspace from '../components/Workspace'
import { EmptyState, LoadingCards, PageHeading } from '../components/ui'

export default function InterviewHistory() {
  const [interviews, setInterviews] = useState([])
  const [status, setStatus] = useState('loading')
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    let active = true
    async function getMyInterviews() {
      try {
        const result = await axios.get(ServerUrl + '/api/interview/get-interview', { withCredentials: true })
        if (!active) return
        setInterviews(result.data)
        setStatus('ready')
      } catch (error) {
        if (active) setStatus(isSignedOut(error) ? 'signed-out' : 'error')
      }
    }
    void getMyInterviews()
    return () => { active = false }
  }, [retry])

  return <Workspace>
    <PageHeading title="Interview history" description="Review past sessions, scores, and feedback." back={{ to: '/', label: 'Overview' }} action={<Link className="button button-primary" to="/interview"><Mic size={17} /> Start Interview</Link>} />
    {status === 'loading' && <LoadingCards label="Loading interview history" />}
    {status === 'error' && <EmptyState icon={CircleAlert} title="History is unavailable" description="We couldn’t load your interviews. Please try again." action={<button className="button button-secondary" type="button" onClick={() => { setStatus('loading'); setRetry(value => value + 1) }}>Try again</button>} />}
    {status === 'signed-out' && <EmptyState icon={History} title="Sign in to see your history" description="Your previous interviews are linked to your account." action={<Link className="button button-primary" to="/auth">Sign in <ArrowRight size={16} /></Link>} />}
    {status === 'ready' && (interviews.length === 0
      ? <EmptyState icon={History} title="No interviews yet" description="Your first session and performance report will appear here." action={<Link className="button button-secondary" to="/interview">Start your first interview <ArrowRight size={16} /></Link>} />
      : <section className="panel history-list" aria-label="Interview sessions">
        <header className="history-list-header"><h2>Sessions</h2><span className="pill">{interviews.length} {interviews.length === 1 ? 'interview' : 'interviews'}</span></header>
        <ul>{interviews.map(item => <li key={item._id}>
          <Link to={`/report/${item._id}`} className="history-row">
            <span className="feature-icon"><Mic size={19} /></span>
            <div className="history-role"><h3>{item.role}</h3><span>{item.experience} · {item.mode}</span></div>
            <span className="history-date"><CalendarDays size={15} /> {new Date(item.createdAt).toLocaleDateString()}</span>
            <span className={`pill history-status ${item.status === 'completed' ? 'pill-success' : 'pill-warning'}`}>{item.status}</span>
            <div className="history-score"><strong>{item.finalScore || 0}<small>/10</small></strong><span>Overall score</span></div>
            <ChevronRight className="history-arrow" size={18} />
          </Link>
        </li>)}</ul>
      </section>)}
  </Workspace>
}
