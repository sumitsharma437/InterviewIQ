import { lazy, Suspense, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { Modal, Spinner } from './ui'

const Auth = lazy(() => import('../pages/Auth'))

export default function AuthModel({ onClose }) {
  const { userData } = useSelector(state => state.user)
  useEffect(() => {
    if (userData) onClose()
  }, [userData, onClose])
  return <Modal label="sign-in-title" onClose={onClose}>
    <Suspense fallback={<div className="auth-loading" role="status"><Spinner />Loading sign-in…</div>}>
      <Auth isModel />
    </Suspense>
  </Modal>
}
