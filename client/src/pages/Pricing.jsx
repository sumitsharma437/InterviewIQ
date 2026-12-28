import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { ArrowRight, Check, Coins, Layers3, Sparkles } from 'lucide-react'
import axios from 'axios'
import { isSignedOut, ServerUrl } from '../utils/api'
import { setUserData } from '../redux/userSlice'
import Workspace from '../components/Workspace'
import { Notice, PageHeading, Spinner } from '../components/ui'

const plans = [
  { id: 'free', name: 'Free', price: 0, credits: 100, icon: Coins, badge: 'Default', description: 'Try an AI interview and see how the feedback works.', features: ['100 AI Interview Credits', 'Basic Performance Report', 'Voice Interview Access', 'Limited History Tracking'] },
  { id: 'basic', name: 'Starter Pack', price: 100, credits: 150, icon: Layers3, description: 'Get more practice with detailed feedback and analytics.', features: ['150 AI Interview Credits', 'Detailed Feedback', 'Performance Analytics', 'Full Interview History'] },
  { id: 'pro', name: 'Pro Pack', price: 500, credits: 650, icon: Sparkles, badge: 'Best value', description: 'Prepare across multiple sessions and track skill trends.', features: ['650 AI Interview Credits', 'Advanced AI Feedback', 'Skill Trend Analysis', 'Priority AI Processing'] },
]

export default function Pricing() {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const [selectedPlan, setSelectedPlan] = useState('free')
  const [loadingPlan, setLoadingPlan] = useState(null)
  const [paymentError, setPaymentError] = useState('')

  const handlePayment = async (plan) => {
    setPaymentError('')
    setLoadingPlan(plan.id)
    try {
      const result = await axios.post(ServerUrl + '/api/payment/order', {
        planId: plan.id,
      }, { withCredentials: true })

      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: result.data.amount,
        currency: 'INR',
        name: 'InterviewIQ.AI',
        description: `${plan.name} - ${plan.credits} Credits`,
        order_id: result.data.id,
        handler: async function (response) {
          try {
            const verifypay = await axios.post(ServerUrl + '/api/payment/verify', response, { withCredentials: true })
            dispatch(setUserData(verifypay.data.user))
            alert('Payment successful. Credits added!')
            navigate('/')
          } catch {
            setPaymentError('We couldn’t verify the payment. Check your credit balance before trying again.')
          }
        },
        theme: { color: '#5145db' },
      }

      const rzp = new window.Razorpay(options)
      rzp.open()
    } catch (error) {
      setPaymentError(isSignedOut(error) ? 'Sign in before purchasing credits.' : 'Checkout couldn’t open. Please try again.')
    } finally {
      setLoadingPlan(null)
    }
  }

  return <Workspace>
    <PageHeading title="Interview credits" description="Choose a credit pack for your next round of practice." back={{ to: '/', label: 'Overview' }} />
    <Notice>{paymentError}</Notice>
    <div className="pricing-grid">
      {plans.map(plan => {
        const Icon = plan.icon
        const isSelected = plan.id === selectedPlan
        const isFree = plan.id === 'free'
        const isLoading = loadingPlan === plan.id
        return <article key={plan.id} className={`panel price-card ${isSelected ? 'price-selected' : ''}`} onClick={isFree || isSelected ? undefined : () => setSelectedPlan(plan.id)}>
          <div className="price-card-top"><span className="feature-icon"><Icon size={21} /></span>{plan.badge && <span className="pill">{plan.badge}</span>}</div>
          <h2>{plan.name}</h2>
          <div className="price-amount">₹{plan.price}<span>{plan.credits} credits</span></div>
          <p>{plan.description}</p>
          <ul>{plan.features.map(feature => <li key={feature}><Check size={17} />{feature}</li>)}</ul>
          {!isFree && <button className={`button ${isSelected ? 'button-primary' : 'button-secondary'}`} type="button" disabled={Boolean(loadingPlan)} onClick={event => {
            event.stopPropagation()
            if (isSelected) void handlePayment(plan)
            else setSelectedPlan(plan.id)
          }}>{isLoading ? <><Spinner /> Processing…</> : isSelected ? <>Proceed to Pay <ArrowRight size={17} /></> : 'Select Plan'}</button>}
        </article>
      })}
    </div>
  </Workspace>
}
