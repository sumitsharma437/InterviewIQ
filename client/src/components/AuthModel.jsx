import { useEffect } from 'react'
import { useSelector } from 'react-redux'
import Auth from '../pages/Auth'
import { Modal } from './ui'

export default function AuthModel({ onClose }) {
  const { userData } = useSelector(state => state.user)
  useEffect(() => {
    if (userData) onClose()
  }, [userData, onClose])
  return <Modal label="sign-in-title" onClose={onClose}><Auth isModel /></Modal>
}
