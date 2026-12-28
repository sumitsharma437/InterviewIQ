import { buildStyles, CircularProgressbar } from 'react-circular-progressbar'
import 'react-circular-progressbar/dist/styles.css'

export default function Timer({ timeLeft, totalTime }) {
  return <div className="timer-ring" aria-label={`${timeLeft} seconds left`}>
    <CircularProgressbar value={timeLeft / totalTime * 100} text={`${timeLeft}s`} styles={buildStyles({
      textSize: '24px',
      pathColor: timeLeft <= 10 ? 'var(--danger)' : 'var(--accent)',
      textColor: 'var(--text)',
      trailColor: 'var(--line)',
    })} />
  </div>
}
