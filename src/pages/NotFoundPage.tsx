import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <div className="page empty-state">
      <h1 className="page-title">Page not found</h1>
      <p>There is nothing at this address.</p>
      <Link to="/" className="button button--primary">
        Back to Expenses
      </Link>
    </div>
  )
}
