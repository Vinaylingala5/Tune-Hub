import { Link } from 'react-router-dom'

export default function Upsell() {
  return (
    <div className="card center">
      <h2>Premium required</h2>
      <p className="muted">Unlock ad-free streaming and the full library with a premium membership.</p>
      <Link className="btn" to="/pay">Go premium</Link>
    </div>
  )
}
