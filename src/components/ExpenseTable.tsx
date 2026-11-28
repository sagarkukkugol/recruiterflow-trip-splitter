import { describeSplit, formatDate, memberName } from '../lib/expenses'
import { formatPaise } from '../lib/money'
import type { Expense, Member } from '../types'

interface ExpenseTableProps {
  expenses: Expense[]
  members: Member[]
  onDelete: (expense: Expense) => void
}

/** On narrow screens CSS turns each row into a card; data-label supplies the column name. */
export function ExpenseTable({ expenses, members, onDelete }: ExpenseTableProps) {
  return (
    <div className="table-wrap">
      <table className="expense-table">
        <caption className="visually-hidden">Expenses, newest first</caption>
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Description</th>
            <th scope="col">Category</th>
            <th scope="col">Paid by</th>
            <th scope="col" className="num">
              Amount
            </th>
            <th scope="col">Split</th>
            <th scope="col">
              <span className="visually-hidden">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {expenses.map((expense) => (
            <tr key={expense.id}>
              <td data-label="Date">
                <time dateTime={expense.date}>{formatDate(expense.date)}</time>
              </td>
              <td data-label="Description" className="expense-table__description">
                {expense.description}
              </td>
              <td data-label="Category">
                <span className={`tag tag--${expense.category.toLowerCase()}`}>{expense.category}</span>
              </td>
              <td data-label="Paid by">{memberName(members, expense.paidBy)}</td>
              <td data-label="Amount" className="num">
                {formatPaise(expense.amount)}
              </td>
              <td data-label="Split">{describeSplit(expense)}</td>
              <td className="expense-table__actions">
                <button
                  type="button"
                  className="button button--danger button--small"
                  onClick={() => onDelete(expense)}
                  aria-label={`Delete ${expense.description}`}
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
