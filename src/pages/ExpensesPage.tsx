import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { BalanceList } from '../components/BalanceList'
import { ExpenseTable } from '../components/ExpenseTable'
import { Notice } from '../components/Notice'
import { isCategory } from '../lib/expenseSchema'
import { filterByCategory, totalAmount, type CategoryFilter } from '../lib/expenses'
import { formatPaise } from '../lib/money'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { expenseDeleted } from '../store/expensesSlice'
import { selectBalances, selectMembers, selectSortedExpenses } from '../store/selectors'
import { CATEGORIES, type Expense } from '../types'

/** Shape of router state passed by the Add expense page after saving. */
export interface FlashState {
  flash: string
}

function readFlash(state: unknown): string | null {
  if (typeof state === 'object' && state !== null && 'flash' in state && typeof state.flash === 'string') {
    return state.flash
  }
  return null
}

export function ExpensesPage() {
  const dispatch = useAppDispatch()
  const members = useAppSelector(selectMembers)
  const expenses = useAppSelector(selectSortedExpenses)
  const balances = useAppSelector(selectBalances)
  const location = useLocation()
  const navigate = useNavigate()

  // Filter and messages are view-only state, so they live in the component, not Redux.
  const [category, setCategory] = useState<CategoryFilter>('All')
  const [notice, setNotice] = useState<string | null>(() => readFlash(location.state))

  // Clear the router state so the "added" message does not come back on reload or Back.
  useEffect(() => {
    if (readFlash(location.state) !== null) {
      void navigate(location.pathname, { replace: true, state: null })
    }
  }, [location.state, location.pathname, navigate])

  const visible = filterByCategory(expenses, category)
  const total = totalAmount(visible)

  const handleDelete = (expense: Expense) => {
    if (window.confirm(`Delete "${expense.description}"? This cannot be undone.`)) {
      dispatch(expenseDeleted(expense.id))
      setNotice(`"${expense.description}" was deleted.`)
    }
  }

  return (
    <div className="page">
      {notice && <Notice message={notice} onDismiss={() => setNotice(null)} />}

      <section aria-labelledby="balances-heading" className="section">
        <h1 id="balances-heading" className="page-title">
          Balances
        </h1>
        <BalanceList balances={balances} />
      </section>

      <section aria-labelledby="expenses-heading" className="section">
        <div className="section__header">
          <h2 id="expenses-heading">Expenses</h2>
          <Link to="/expenses/new" className="button button--primary">
            Add expense
          </Link>
        </div>

        {expenses.length === 0 ? (
          <div className="empty-state">
            <p className="empty-state__title">No expenses yet</p>
            <p>Add the first shared expense of the trip to see who owes whom.</p>
            <Link to="/expenses/new" className="button button--primary">
              Add expense
            </Link>
          </div>
        ) : (
          <>
            <div className="toolbar">
              <div className="toolbar__filter">
                <label htmlFor="category-filter">Category</label>
                <select
                  id="category-filter"
                  className="input"
                  value={category}
                  onChange={(e) => setCategory(isCategory(e.target.value) ? e.target.value : 'All')}
                >
                  <option value="All">All categories</option>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <p className="toolbar__total" aria-live="polite">
                Total shown: <strong data-testid="filtered-total">{formatPaise(total)}</strong>
                <span className="toolbar__count">
                  {' '}
                  ({visible.length} {visible.length === 1 ? 'expense' : 'expenses'})
                </span>
              </p>
            </div>

            {visible.length === 0 ? (
              <div className="empty-state">
                <p className="empty-state__title">No {category} expenses</p>
                <p>Nothing has been recorded in this category yet.</p>
                <button type="button" className="button" onClick={() => setCategory('All')}>
                  Show all categories
                </button>
              </div>
            ) : (
              <ExpenseTable expenses={visible} members={members} onDelete={handleDelete} />
            )}
          </>
        )}
      </section>
    </div>
  )
}
