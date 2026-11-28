import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Field } from '../components/Field'
import { describedBy } from '../components/fieldAria'
import { SplitEditor } from '../components/SplitEditor'
import { todayLocalIso } from '../lib/dates'
import {
  DESCRIPTION_MAX,
  emptyFormValues,
  validateAmount,
  validateExpenseForm,
  type ExpenseFormValues,
  type FormErrors,
} from '../lib/validation'
import { expenseAdded } from '../store/expensesSlice'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { selectMembers } from '../store/selectors'
import { CATEGORIES } from '../types'
import type { FlashState } from './ExpensesPage'

const NO_ERRORS: FormErrors = { shares: {} }

/** Ids of the inputs in visual order, used to move focus to the first error. */
const FIELD_ORDER = ['description', 'amount', 'paidBy', 'date', 'category'] as const

export function AddExpensePage() {
  const members = useAppSelector(selectMembers)
  const dispatch = useAppDispatch()
  const navigate = useNavigate()

  const [today] = useState(todayLocalIso)
  const [values, setValues] = useState<ExpenseFormValues>(() => emptyFormValues(members, today))
  // Errors appear only after the first Save, then stay in sync as the user fixes things.
  const [submitted, setSubmitted] = useState(false)

  const result = validateExpenseForm(values, members, today)
  const errors = submitted && !result.ok ? result.errors : NO_ERRORS
  const amountPaise = validateAmount(values.amount).paise

  const update = (patch: Partial<ExpenseFormValues>) => setValues((prev) => ({ ...prev, ...patch }))

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)
    if (!result.ok) {
      const firstField = FIELD_ORDER.find((f) => result.errors[f] !== undefined)
      const firstShare = Object.keys(result.errors.shares)[0]
      const firstMember = members[0]?.id ?? ''
      const splitTarget = values.splitType === 'equal' ? `equal-${firstMember}` : `share-${firstShare ?? firstMember}`
      const targetId = firstField ?? splitTarget
      document.getElementById(targetId)?.focus()
      return
    }
    dispatch(expenseAdded(result.expense))
    const state: FlashState = { flash: `"${result.expense.description}" was added.` }
    void navigate('/', { state })
  }

  return (
    <div className="page page--narrow">
      <h1 className="page-title">Add expense</h1>

      <form className="card form" onSubmit={handleSubmit} noValidate>
        <Field
          id="description"
          label="Description"
          hint={`${values.description.trim().length}/${DESCRIPTION_MAX} characters`}
          error={errors.description}
        >
          <input
            id="description"
            className="input"
            type="text"
            value={values.description}
            aria-invalid={errors.description ? true : undefined}
            aria-describedby={describedBy('description', errors.description, 'hint')}
            onChange={(e) => update({ description: e.target.value })}
          />
        </Field>

        <div className="form__row">
          <Field id="amount" label="Amount (₹)" error={errors.amount}>
            <input
              id="amount"
              className="input"
              type="text"
              inputMode="decimal"
              placeholder="0.00"
              autoComplete="off"
              value={values.amount}
              aria-invalid={errors.amount ? true : undefined}
              aria-describedby={describedBy('amount', errors.amount)}
              onChange={(e) => update({ amount: e.target.value })}
            />
          </Field>

          <Field id="date" label="Date" error={errors.date}>
            <input
              id="date"
              className="input"
              type="date"
              max={today}
              value={values.date}
              aria-invalid={errors.date ? true : undefined}
              aria-describedby={describedBy('date', errors.date)}
              onChange={(e) => update({ date: e.target.value })}
            />
          </Field>
        </div>

        <div className="form__row">
          <Field id="paidBy" label="Paid by" error={errors.paidBy}>
            <select
              id="paidBy"
              className="input"
              value={values.paidBy}
              aria-invalid={errors.paidBy ? true : undefined}
              aria-describedby={describedBy('paidBy', errors.paidBy)}
              onChange={(e) => update({ paidBy: e.target.value })}
            >
              <option value="">Choose a member</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </Field>

          <Field id="category" label="Category" error={errors.category}>
            <select
              id="category"
              className="input"
              value={values.category}
              aria-invalid={errors.category ? true : undefined}
              aria-describedby={describedBy('category', errors.category)}
              onChange={(e) => update({ category: e.target.value })}
            >
              <option value="">Choose a category</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <SplitEditor
          members={members}
          values={values}
          amountPaise={amountPaise}
          error={errors.split}
          shareErrors={errors.shares}
          onChange={update}
        />

        <div className="form__actions">
          <button type="button" className="button" onClick={() => void navigate('/')}>
            Cancel
          </button>
          <button type="submit" className="button button--primary">
            Save expense
          </button>
        </div>
      </form>
    </div>
  )
}
