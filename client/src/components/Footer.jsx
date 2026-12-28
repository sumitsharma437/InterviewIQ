import { Link } from 'react-router-dom'
import { Brand } from './ui'

export default function Footer() {
  return <footer className="site-footer"><div className="site-width footer-inner">
    <Brand />
    <nav aria-label="Footer navigation"><a href="#how-it-works">How it works</a><Link to="/pricing">Pricing</Link></nav>
  </div></footer>
}
