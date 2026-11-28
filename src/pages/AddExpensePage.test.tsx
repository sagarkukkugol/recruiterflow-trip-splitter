import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderApp } from '../test/renderApp'

describe('Add expense form', () => {
  it('shows an error next to every invalid field and does not save', async () => {
    const { user, store } = renderApp('/expenses/new')
    const before = store.getState().expenses.length

    await user.type(screen.getByLabelText('Amount (₹)'), '-50')
    for (const box of screen.getAllByRole('checkbox')) await user.click(box) // untick everyone
    await user.click(screen.getByRole('button', { name: 'Save expense' }))

    expect(screen.getByLabelText('Description')).toHaveAccessibleDescription(/Description is required/)
    expect(screen.getByLabelText('Amount (₹)')).toHaveAccessibleDescription('Amount must be more than ₹0')
    expect(screen.getByLabelText('Paid by')).toHaveAccessibleDescription('Choose who paid')
    expect(screen.getByLabelText('Category')).toHaveAccessibleDescription('Choose a category')
    expect(screen.getByText('Select at least one member')).toBeInTheDocument()

    expect(store.getState().expenses).toHaveLength(before)
    expect(screen.getByRole('heading', { name: 'Add expense' })).toBeInTheDocument()
    // Focus moves to the first broken field so keyboard users land on it.
    expect(screen.getByLabelText('Description')).toHaveFocus()
  })

  it('shows how much is left to assign for exact amounts and blocks saving', async () => {
    const { user, store } = renderApp('/expenses/new')
    await user.type(screen.getByLabelText('Description'), 'Parasailing')
    await user.type(screen.getByLabelText('Amount (₹)'), '100')
    await user.selectOptions(screen.getByLabelText('Paid by'), 'Kabir')
    await user.selectOptions(screen.getByLabelText('Category'), 'Activities')
    await user.click(screen.getByLabelText('Exact amounts'))
    await user.type(screen.getByLabelText('Aarav (₹)'), '50')
    await user.type(screen.getByLabelText('Diya (₹)'), '37.50')
    await user.click(screen.getByRole('button', { name: 'Save expense' }))

    expect(screen.getAllByText('₹12.50 left to assign').length).toBeGreaterThan(0)
    expect(store.getState().expenses).toHaveLength(6)
  })

  it('saves a valid expense, redirects to Expenses and confirms', async () => {
    const { user, store } = renderApp('/expenses/new')
    await user.type(screen.getByLabelText('Description'), 'Ferry tickets')
    await user.type(screen.getByLabelText('Amount (₹)'), '100')
    await user.selectOptions(screen.getByLabelText('Paid by'), 'Meera')
    await user.selectOptions(screen.getByLabelText('Category'), 'Travel')
    // Equal split between Aarav, Diya and Kabir only — the payer is not included.
    await user.click(screen.getByLabelText('Meera'))
    await user.click(screen.getByLabelText('Rohan'))
    await user.click(screen.getByRole('button', { name: 'Save expense' }))

    const saved = store.getState().expenses.at(-1)
    expect(saved).toMatchObject({
      description: 'Ferry tickets',
      amount: 10000,
      paidBy: 'm4',
      category: 'Travel',
      split: { type: 'equal', memberIds: ['m1', 'm2', 'm3'] },
    })
    expect(store.getState().expenses).toHaveLength(7)

    // Redirected to the Expenses page with a success message.
    expect(screen.getByRole('heading', { name: 'Balances' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('"Ferry tickets" was added.')
    expect(within(screen.getByRole('table')).getByText('Ferry tickets')).toBeInTheDocument()
  })

  it('saves a percentage split', async () => {
    const { user, store } = renderApp('/expenses/new')
    await user.type(screen.getByLabelText('Description'), 'Boat')
    await user.type(screen.getByLabelText('Amount (₹)'), '1499.99')
    await user.selectOptions(screen.getByLabelText('Paid by'), 'Aarav')
    await user.selectOptions(screen.getByLabelText('Category'), 'Other')
    await user.click(screen.getByLabelText('Percentages'))
    await user.type(screen.getByLabelText('Aarav (%)'), '60')
    await user.type(screen.getByLabelText('Rohan (%)'), '40')
    await user.click(screen.getByRole('button', { name: 'Save expense' }))

    expect(store.getState().expenses.at(-1)).toMatchObject({ amount: 149999, split: { type: 'percent', shares: { m1: 60, m5: 40 } } })
  })

  it('Cancel goes back without saving', async () => {
    const { user, store } = renderApp('/expenses/new')
    await user.type(screen.getByLabelText('Description'), 'Never mind')
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.getByRole('heading', { name: 'Balances' })).toBeInTheDocument()
    expect(store.getState().expenses).toHaveLength(6)
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })
})
