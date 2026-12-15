import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'

interface Order { keyId: string; orderId: string; amount: number; currency: string }
interface RazorpayResponse { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }
declare global {
  interface Window { Razorpay: new (o: object) => { open: () => void } }
}

function loadCheckout(): Promise<void> {
  if (window.Razorpay) return Promise.resolve()
  return new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = 'https://checkout.razorpay.com/v1/checkout.js'
    s.onload = () => resolve()
    s.onerror = () => reject(new Error('Could not load Razorpay checkout'))
    document.body.appendChild(s)
  })
}

export default function Pay() {
  const { user, refresh } = useAuth()
  const nav = useNavigate()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (user?.premium) return <div className="card center"><h2>You’re premium ★</h2><p className="muted">Enjoy the full library.</p></div>

  async function buy() {
    setError('')
    setBusy(true)
    try {
      await loadCheckout()
      const order = await api.post<Order>('/payment/order')
      new window.Razorpay({
        key: order.keyId,
        order_id: order.orderId,
        amount: order.amount,
        currency: order.currency,
        name: 'TuneHub',
        description: 'Premium membership',
        theme: { color: '#1db954' },
        handler: async (r: RazorpayResponse) => {
          try {
            await api.post('/payment/verify', {
              orderId: r.razorpay_order_id, paymentId: r.razorpay_payment_id, signature: r.razorpay_signature,
            })
            await refresh()
            nav('/songs')
          } catch (e) {
            setError((e as Error).message)
            setBusy(false)
          }
        },
        modal: { ondismiss: () => setBusy(false) },
      }).open()
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <div className="card narrow center">
      <h1>Go premium</h1>
      <p className="muted">Ad-free streaming, high-quality audio and the full library.</p>
      {error && <p className="error">{error}</p>}
      <button className="btn" onClick={buy} disabled={busy}>{busy ? 'Working…' : 'Buy premium'}</button>
    </div>
  )
}
