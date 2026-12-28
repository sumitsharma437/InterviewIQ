import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { motion as Motion } from 'motion/react'
import { ArrowRight, AudioLines, Mic, MicOff, Sparkles } from 'lucide-react'
import axios from 'axios'
import maleVideo from '../assets/videos/male-ai.mp4'
import femaleVideo from '../assets/videos/female-ai.mp4'
import { ServerUrl } from '../utils/api'
import Timer from './Timer'
import { Brand, Notice, Spinner, ThemeToggle } from './ui'

const pause = ms => new Promise(resolve => setTimeout(resolve, ms))

export default function Step2Interview({ interviewData, onFinish }) {
  const { interviewId, questions, userName } = interviewData
  const [isIntroPhase, setIsIntroPhase] = useState(true)
  const [isMicOn, setIsMicOn] = useState(true)
  const [isAIPlaying, setIsAIPlaying] = useState(false)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [answer, setAnswer] = useState('')
  const [feedback, setFeedback] = useState('')
  const [timeLeft, setTimeLeft] = useState(questions[0]?.timeLimit || 60)
  const [voiceGender, setVoiceGender] = useState('female')
  const [subtitle, setSubtitle] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isAdvancing, setIsAdvancing] = useState(false)
  const [error, setError] = useState('')
  const [micError, setMicError] = useState('')
  const recognitionRef = useRef(null)
  const videoRef = useRef(null)
  const micEnabled = useRef(true)
  const speaking = useRef(false)
  const voiceRef = useRef(null)
  const speechRef = useRef(null)
  const submittingRef = useRef(false)
  const currentQuestion = questions[currentIndex]
  const isLastQuestion = currentIndex + 1 >= questions.length
  const Recognition = window.webkitSpeechRecognition || window.SpeechRecognition

  useEffect(() => {
    const synth = window.speechSynthesis
    if (!synth) return
    function loadVoices() {
      const voices = synth.getVoices()
      if (!voices.length) return
      const female = voices.find(voice => /zira|samantha|female/i.test(voice.name))
      const male = voices.find(voice => /david|mark|\bmale/i.test(voice.name))
      voiceRef.current = female || male || voices[0]
      setVoiceGender(!female && male ? 'male' : 'female')
    }
    loadVoices()
    synth.addEventListener('voiceschanged', loadVoices)
    return () => {
      synth.removeEventListener('voiceschanged', loadVoices)
      speechRef.current?.()
      synth.cancel()
    }
  }, [])

  useEffect(() => {
    if (!Recognition) return
    const recognition = new Recognition()
    recognition.lang = 'en-US'
    recognition.continuous = true
    recognition.interimResults = false
    recognition.onresult = event => {
      const transcript = event.results[event.results.length - 1][0].transcript
      setAnswer(previous => previous + ' ' + transcript)
    }
    recognition.onerror = event => {
      if (event.error === 'not-allowed' || event.error === 'audio-capture' || event.error === 'service-not-allowed') {
        micEnabled.current = false
        setIsMicOn(false)
        setMicError('The microphone is unavailable. You can keep answering by typing.')
      }
    }
    recognitionRef.current = recognition
    return () => {
      recognition.onresult = null
      recognition.onerror = null
      recognition.abort()
      recognitionRef.current = null
    }
  }, [Recognition])

  function startMic() {
    if (!micEnabled.current || speaking.current || !recognitionRef.current) return
    try {
      recognitionRef.current.start()
      setMicError('')
    } catch (error) {
      // Browsers can reject a second start while recognition is already running.
      if (error.name !== 'InvalidStateError') setMicError('The microphone couldn’t start. You can keep answering by typing.')
    }
  }

  function stopMic() {
    recognitionRef.current?.stop()
  }

  function toggleMic() {
    micEnabled.current = !micEnabled.current
    setIsMicOn(micEnabled.current)
    if (micEnabled.current) startMic()
    else stopMic()
  }

  function speakText(text) {
    const synth = window.speechSynthesis
    if (!synth || !window.SpeechSynthesisUtterance) return Promise.resolve()
    speechRef.current?.()
    synth.cancel()

    return new Promise(resolve => {
      const utterance = new SpeechSynthesisUtterance(text.replace(/,/g, ', ... ').replace(/\./g, '. ... '))
      if (voiceRef.current) utterance.voice = voiceRef.current
      utterance.rate = 0.92
      utterance.pitch = 1.05
      const finish = (resumeMic = true) => {
        if (speechRef.current !== cancel) return
        speechRef.current = null
        clearTimeout(timeout)
        utterance.onstart = null
        utterance.onend = null
        utterance.onerror = null
        const video = videoRef.current
        if (video) { video.pause(); video.currentTime = 0 }
        speaking.current = false
        setIsAIPlaying(false)
        setSubtitle('')
        if (resumeMic) startMic()
        resolve()
      }
      const cancel = () => finish(false)
      // Some speech engines can fail silently without emitting an end or error event.
      const timeout = setTimeout(() => { finish(); synth.cancel() }, Math.max(5000, text.length * 110))
      speechRef.current = cancel
      utterance.onstart = () => {
        speaking.current = true
        setIsAIPlaying(true)
        stopMic()
        videoRef.current?.play().catch(() => {})
      }
      utterance.onend = () => finish()
      utterance.onerror = () => finish()
      setSubtitle(text)
      synth.speak(utterance)
    })
  }

  const playPrompt = useEffectEvent(async (isCurrent) => {
    if (isIntroPhase) {
      await speakText(`Hi ${userName}, it's great to meet you today. I hope you're feeling confident and ready.`)
      if (!isCurrent()) return
      await pause(300)
      if (!isCurrent()) return
      await speakText("I'll ask you a few questions. Just answer naturally, and take your time. Let's begin.")
      if (isCurrent()) setIsIntroPhase(false)
    } else if (currentQuestion) {
      await pause(800)
      if (!isCurrent()) return
      if (isLastQuestion) await speakText('Alright, this one might be a bit more challenging.')
      if (!isCurrent()) return
      await speakText(currentQuestion.question)
      if (isCurrent()) startMic()
    }
  })

  useEffect(() => {
    let current = true
    // Allow the first effect's cleanup to settle before starting speech.
    const task = setTimeout(() => playPrompt(() => current), 0)
    return () => { current = false; clearTimeout(task) }
  }, [isIntroPhase, currentIndex])

  const startCountdown = !isIntroPhase && Boolean(currentQuestion)
  useEffect(() => {
    if (!startCountdown) return
    const timer = setInterval(() => {
      setTimeLeft(previous => Math.max(0, previous - 1))
    }, 1000)
    return () => clearInterval(timer)
  }, [startCountdown, currentIndex])

  async function submitAnswer() {
    if (submittingRef.current || !currentQuestion) return
    stopMic()
    submittingRef.current = true
    setIsSubmitting(true)
    setError('')
    try {
      const result = await axios.post(ServerUrl + '/api/interview/submit-answer', {
        interviewId,
        questionIndex: currentIndex,
        answer,
        timeTaken: currentQuestion.timeLimit - timeLeft,
      }, { withCredentials: true })
      setFeedback(result.data.feedback)
      void speakText(result.data.feedback)
    } catch {
      setError('Your answer couldn’t be submitted. Try again to keep going.')
    } finally {
      submittingRef.current = false
      setIsSubmitting(false)
    }
  }

  const submitWhenTimeExpires = useEffectEvent(() => {
    if (!isIntroPhase && timeLeft === 0 && !feedback) void submitAnswer()
  })

  useEffect(() => { submitWhenTimeExpires() }, [timeLeft])

  async function handleNext() {
    setIsAdvancing(true)
    setError('')
    try {
      if (isLastQuestion) {
        stopMic()
        micEnabled.current = false
        setIsMicOn(false)
        const result = await axios.post(ServerUrl + '/api/interview/finish', { interviewId }, { withCredentials: true })
        onFinish(result.data)
        return
      }
      setAnswer('')
      setFeedback('')
      await speakText("Alright, let's move to the next question.")
      setTimeLeft(questions[currentIndex + 1]?.timeLimit || 60)
      setCurrentIndex(currentIndex + 1)
    } catch {
      setError('We couldn’t finish the interview. Try again to get your report.')
    } finally {
      setIsAdvancing(false)
    }
  }

  return <div className="session-page">
    <a className="skip-link" href="#main-content">Skip to content</a>
    <header className="session-top"><div className="site-width session-top-inner"><Brand /><ThemeToggle /></div></header>
    <main className="site-width session-main" id="main-content" tabIndex={-1}>
      <header className="session-heading"><div><h1>Interview room</h1><p>{userName}</p></div>{currentQuestion && <span className="pill">Question {currentIndex + 1} of {questions.length}</span>}</header>
      <div className="session-grid">
        <aside className="session-aside" aria-label="AI interviewer and timer">
          <div className="panel interviewer">
            <div className="interviewer-head"><AudioLines size={18} /><strong>AI interviewer</strong><span className={`interviewer-status ${isAIPlaying ? 'speaking' : ''}`}><i />{isAIPlaying ? 'Speaking' : 'Ready'}</span></div>
            <div className="interviewer-video"><video src={voiceGender === 'male' ? maleVideo : femaleVideo} key={voiceGender} ref={videoRef} muted playsInline preload="auto" aria-hidden="true" /></div>
            {subtitle && <p className="interviewer-caption">{subtitle}</p>}
          </div>
          <div className="panel session-clock"><div><strong>Time remaining</strong><p>Question {currentIndex + 1} / {questions.length}</p></div><Timer timeLeft={timeLeft} totalTime={currentQuestion?.timeLimit || 60} /></div>
        </aside>

        <section className="panel answer-panel" aria-label="Question and answer">
          <div className="question-box">
            <span className="feature-icon"><Sparkles size={20} /></span>
            <div><span>{isIntroPhase ? 'Introduction' : `Question ${currentIndex + 1}`}</span>
              <h2>{isIntroPhase ? 'Meet your AI interviewer' : currentQuestion?.question || 'No question available'}</h2>
            </div>
          </div>
          <label htmlFor="interview-answer">Your answer</label>
          <textarea id="interview-answer" placeholder="Type your answer here…" value={answer} onChange={event => setAnswer(event.target.value)} />
          <Notice>{micError}</Notice>
          <Notice>{error}</Notice>
          {!feedback ? <div className="answer-actions">
            <button className="button button-secondary mic-button" type="button" aria-pressed={Boolean(Recognition) && isMicOn} onClick={toggleMic} disabled={!Recognition}>
              {isMicOn && Recognition ? <Mic size={18} /> : <MicOff size={18} />}{Recognition ? (isMicOn ? 'Mic on' : 'Mic off') : 'Mic unavailable'}
            </button>
            <button className="button button-primary" type="button" onClick={submitAnswer} disabled={isSubmitting || isAdvancing || !currentQuestion}>{isSubmitting ? <><Spinner /> Submitting…</> : <>Submit Answer <ArrowRight size={17} /></>}</button>
          </div> : <Motion.div className="feedback-card" initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }}>
            <div aria-live="polite"><h3><Sparkles size={17} /> AI feedback</h3><p>{feedback}</p></div>
            <button className="button button-primary" type="button" onClick={handleNext} disabled={isAdvancing}>{isAdvancing ? <Spinner /> : null}{isLastQuestion ? 'Finish Interview' : 'Next Question'} <ArrowRight size={17} /></button>
          </Motion.div>}
        </section>
      </div>
    </main>
  </div>
}
