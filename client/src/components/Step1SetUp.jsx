import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { ArrowRight, AudioLines, BarChart3, BriefcaseBusiness, Check, ChevronDown, Clock3, CodeXml, FileUp } from 'lucide-react'
import axios from 'axios'
import { isSignedOut, ServerUrl } from '../utils/api'
import { setUserData } from '../redux/userSlice'
import { Notice, PageHeading, Spinner } from './ui'

export default function Step1SetUp({ onStart }) {
  const { userData } = useSelector(state => state.user)
  const dispatch = useDispatch()
  const [role, setRole] = useState('')
  const [experience, setExperience] = useState('')
  const [mode, setMode] = useState('Technical')
  const [resumeFile, setResumeFile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [projects, setProjects] = useState([])
  const [skills, setSkills] = useState([])
  const [resumeText, setResumeText] = useState('')
  const [analysisDone, setAnalysisDone] = useState(false)
  const [analyzing, setAnalyzing] = useState(false)
  const [resumeError, setResumeError] = useState('')
  const [startError, setStartError] = useState('')

  const handleUploadResume = async () => {
    if (!resumeFile || analyzing) return
    setResumeError('')
    setAnalyzing(true)
    const formdata = new FormData()
    formdata.append('resume', resumeFile)
    try {
      const result = await axios.post(ServerUrl + '/api/interview/resume', formdata, { withCredentials: true })
      setRole(result.data.role || '')
      setExperience(result.data.experience || '')
      setProjects(result.data.projects || [])
      setSkills(result.data.skills || [])
      setResumeText(result.data.resumeText || '')
      setAnalysisDone(true)
    } catch {
      setResumeError('We couldn’t analyze this résumé. Check the PDF and try again.')
    } finally {
      setAnalyzing(false)
    }
  }

  const handleStart = async (event) => {
    event.preventDefault()
    if (!role || !experience || loading) return
    setStartError('')
    setLoading(true)
    try {
      const result = await axios.post(ServerUrl + '/api/interview/generate-questions', { role, experience, mode, resumeText, projects, skills }, { withCredentials: true })
      if (userData) dispatch(setUserData({ ...userData, credits: result.data.creditsLeft }))
      onStart(result.data)
    } catch (error) {
      if (isSignedOut(error)) setStartError('Sign in before starting your interview.')
      else if (error.response?.status === 400) setStartError(error.response.data?.message || 'Check your interview details and try again.')
      else setStartError('We couldn’t start the interview. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return <>
    <PageHeading title="Set up your interview" description="Choose a role, experience level, and interview mode." back={{ to: '/', label: 'Overview' }} />
    <div className="setup-grid">
      <form className="panel setup-form" onSubmit={handleStart}>
        <h2>Interview details</h2>
        <div className="field-pair">
          <label className="field"><span>Job role</span><span className="field-control"><BriefcaseBusiness size={17} /><input type="text" placeholder="e.g. Frontend Engineer" value={role} onChange={event => setRole(event.target.value)} /></span></label>
          <label className="field"><span>Experience</span><span className="field-control"><Clock3 size={17} /><input type="text" placeholder="e.g. 2 years" value={experience} onChange={event => setExperience(event.target.value)} /></span></label>
        </div>
        <label className="field"><span>Interview mode</span><span className="field-control"><CodeXml size={18} /><select value={mode} onChange={event => setMode(event.target.value)}><option value="Technical">Technical Interview</option><option value="HR">HR Interview</option></select><ChevronDown size={16} className="select-chevron" /></span></label>

        <section className="resume-section" aria-labelledby="resume-title">
          <div className="resume-heading"><h3 id="resume-title">Résumé</h3><span className="muted">Optional</span></div>
          {analysisDone ? <div className="resume-results">
            <h4><Check size={18} /> Résumé analysis complete</h4>
            {projects.length > 0 && <div><strong>Projects</strong><ul>{projects.map((project, index) => <li key={index}>{project}</li>)}</ul></div>}
            {skills.length > 0 && <div><strong>Skills</strong><div className="skill-tags">{skills.map((skill, index) => <span className="pill" key={index}>{skill}</span>)}</div></div>}
          </div> : <>
            <label className="upload-field">
              <input className="sr-only" type="file" accept="application/pdf" id="resumeUpload" aria-label="Upload résumé PDF" onChange={event => { setResumeFile(event.target.files[0] || null); setResumeError('') }} />
              <span className="feature-icon"><FileUp size={20} /></span><span><strong>{resumeFile?.name || 'Choose a PDF'}</strong><span>Use your résumé to tailor the questions.</span></span>
            </label>
            {resumeFile && <button className="button button-secondary resume-analyze" type="button" onClick={handleUploadResume} disabled={analyzing}>{analyzing ? <Spinner /> : <FileUp size={16} />}{analyzing ? 'Analyzing…' : 'Analyze Resume'}</button>}
          </>}
          <Notice>{resumeError}</Notice>
        </section>
        <Notice>{startError}</Notice>
        <div className="setup-actions"><button className="button button-primary" type="submit" disabled={!role || !experience || loading}>{loading ? <><Spinner /> Starting…</> : <>Start Interview <ArrowRight size={18} /></>}</button></div>
      </form>

      <aside className="panel setup-guide">
        <span className="feature-icon"><AudioLines size={23} /></span>
        <h2>What to expect</h2>
        <ul>
          <li><Clock3 size={18} /><div><strong>Timed questions</strong><p>Difficulty adapts to your role and experience.</p></div></li>
          <li><AudioLines size={18} /><div><strong>Voice or text</strong><p>Use your microphone or type your answers.</p></div></li>
          <li><BarChart3 size={18} /><div><strong>Performance report</strong><p>Review your scores and feedback after the session.</p></div></li>
        </ul>
        {userData && <Link className="text-link" to="/pricing">{userData.credits || 0} credits available <ArrowRight size={15} /></Link>}
      </aside>
    </div>
  </>
}
