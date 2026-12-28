import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CircleAlert } from 'lucide-react'
import axios from 'axios'
import { ServerUrl } from '../utils/api'
import Workspace from '../components/Workspace'
import { EmptyState, LoadingCards, PageHeading } from '../components/ui'

const Step3Report = lazy(() => import('../components/Step3Report'))

function ReportContent({ id }) {
  const [report, setReport] = useState(null)
  const [status, setStatus] = useState('loading')
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    let active = true
    async function fetchReport() {
      try {
        const result = await axios.get(ServerUrl + '/api/interview/report/' + id, { withCredentials: true })
        if (active) setReport(result.data)
      } catch (error) {
        if (active) setStatus(error.response?.status === 404 ? 'missing' : 'error')
      }
    }
    void fetchReport()
    return () => { active = false }
  }, [id, retry])

  if (report) return <Suspense fallback={<LoadingCards label="Loading interview report" />}><Step3Report report={report} /></Suspense>

  return <>
    <PageHeading title="Interview report" back={{ to: '/history', label: 'Interview history' }} />
    {status === 'loading' ? <LoadingCards label="Loading interview report" />
      : <EmptyState icon={CircleAlert} title={status === 'missing' ? 'Report not found' : 'Report is unavailable'} description={status === 'missing' ? 'Check your interview history for available reports.' : 'We couldn’t load this report. Please try again.'}
          action={status === 'missing' ? <Link className="button button-secondary" to="/history">Interview history</Link> : <button className="button button-secondary" type="button" onClick={() => { setStatus('loading'); setRetry(value => value + 1) }}>Try again</button>} />}
  </>
}

export default function InterviewReport() {
  const { id } = useParams()
  return <Workspace><ReportContent key={id} id={id} /></Workspace>
}
