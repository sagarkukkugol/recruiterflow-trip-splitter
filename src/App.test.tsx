import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderApp } from './test/renderApp'

describe('navigation', () => {
  it('marks the current page in the navbar', async () => {
    const { user } = renderApp('/')
    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(nav.querySelector('[aria-current="page"]')).toHaveTextContent('Expenses')

    await user.click(within(nav).getByRole('link', { name: 'Add expense' }))
    expect(screen.getByRole('heading', { name: 'Add expense' })).toBeInTheDocument()
    expect(nav.querySelector('[aria-current="page"]')).toHaveTextContent('Add expense')
  })

  it('shows Page not found for unknown URLs with a link back', async () => {
    const { user } = renderApp('/nope/really')
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: 'Back to Expenses' }))
    expect(screen.getByRole('heading', { name: 'Balances' })).toBeInTheDocument()
  })
})
