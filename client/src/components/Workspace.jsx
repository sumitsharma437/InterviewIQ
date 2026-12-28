import Navbar, { WorkspaceNav } from './Navbar'

export default function Workspace({ children }) {
  return <div className="workspace">
    <a href="#main-content" className="skip-link">Skip to content</a>
    <Navbar workspace />
    <div className="workspace-grid">
      <WorkspaceNav />
      <main className="workspace-main" id="main-content" tabIndex={-1}>{children}</main>
    </div>
  </div>
}
