import { screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { renderApp } from '../test/renderApp'

const rows = () => within(screen.getByRole('table')).getAllByRole('row').slice(1) // skip header
const balanceOf = (name: string) => {
  const card = within(screen.getByRole('list', { name: 'Balances' })).getByText(name).closest('li')
  if (!card) throw new Error(`no balance card for ${name}`)
  return card.textContent
}

describe('Expenses page', () => {
  it('shows every balance from the sample data', () => {
    renderApp('/')
    expect(balanceOf('Aarav')).toContain('gets back ₹18,554.20')
    expect(balanceOf('Diya')).toContain('owes ₹3,695.78')
    expect(balanceOf('Kabir')).toContain('gets back ₹554.08')
    expect(balanceOf('Meera')).toContain('owes ₹8,112.50')
    expect(balanceOf('Rohan')).toContain('owes ₹7,300.00')
  })

  it('lists expenses newest first with all columns', () => {
    renderApp('/')
    const first = rows()[0]
    if (!first) throw new Error('no rows')
    expect(first).toHaveTextContent('15 Mar 2026')
    expect(first).toHaveTextContent('Airport cab')
    expect(first).toHaveTextContent('Travel')
    expect(first).toHaveTextContent('Aarav')
    expect(first).toHaveTextContent('₹1,499.99')
    expect(first).toHaveTextContent('Percentages, 3 people')
    expect(rows().at(-1)).toHaveTextContent('Villa booking')
  })

  it('filters by category and shows the filtered total', async () => {
    const { user } = renderApp('/')
    expect(screen.getByTestId('filtered-total')).toHaveTextContent('₹42,249.99')

    await user.selectOptions(screen.getByLabelText('Category'), 'Food')
    expect(rows()).toHaveLength(2)
    expect(screen.getByTestId('filtered-total')).toHaveTextContent('₹4,250.00')

    await user.selectOptions(screen.getByLabelText('Category'), 'Travel')
    expect(rows().map((r) => r.textContent)).toEqual([
      expect.stringContaining('Airport cab'),
      expect.stringContaining('Scooter rental'),
    ])
    expect(screen.getByTestId('filtered-total')).toHaveTextContent('₹3,499.99')
  })

  it('shows a category empty state with a way back', async () => {
    const { user } = renderApp('/')
    await user.selectOptions(screen.getByLabelText('Category'), 'Other')
    expect(screen.getByText('No Other expenses')).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(screen.getByTestId('filtered-total')).toHaveTextContent('₹0.00')
    await user.click(screen.getByRole('button', { name: 'Show all categories' }))
    expect(rows()).toHaveLength(6)
  })

  it('deletes after confirmation and recalculates balances', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
    const { user, store } = renderApp('/')

    await user.click(screen.getByRole('button', { name: 'Delete Villa booking' }))

    expect(confirm).toHaveBeenCalledOnce()
    expect(store.getState().expenses.map((e) => e.id)).not.toContain('e1')
    expect(screen.queryByText('Villa booking')).not.toBeInTheDocument()
    // Without the villa, Aarav gets back 18,554.20 - 24,000 + 4,800 = -₹645.80
    expect(balanceOf('Aarav')).toContain('owes ₹645.80')
    expect(balanceOf('Rohan')).toContain('owes ₹2,500.00')
  })

  it('keeps the expense when deletion is cancelled', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    const { user, store } = renderApp('/')
    await user.click(screen.getByRole('button', { name: 'Delete Villa booking' }))
    expect(store.getState().expenses).toHaveLength(6)
    expect(screen.getByText('Villa booking')).toBeInTheDocument()
  })

  it('shows settled up and an empty state when there are no expenses', () => {
    renderApp('/', { expenses: [] })
    expect(screen.getByText('No expenses yet')).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(screen.getAllByText('settled up')).toHaveLength(5)
  })

  it('reaches settled up after deleting everything', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const { user } = renderApp('/')
    for (const button of screen.getAllByRole('button', { name: /^Delete / })) await user.click(button)
    expect(screen.getByText('No expenses yet')).toBeInTheDocument()
    expect(screen.getAllByText('settled up')).toHaveLength(5)
  })
})
