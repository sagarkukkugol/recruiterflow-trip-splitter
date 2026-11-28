import { describe, expect, it } from 'vitest'
import { SAMPLE_MEMBERS } from '../data/sampleData'
import { validateExpenseForm, type ExpenseFormValues } from './validation'

const TODAY = '2026-03-20'

function form(overrides: Partial<ExpenseFormValues> = {}): ExpenseFormValues {
  return {
    description: 'Dinner',
    amount: '100',
    paidBy: 'm1',
    date: '2026-03-15',
    category: 'Food',
    splitType: 'equal',
    equalMemberIds: ['m1', 'm2', 'm3'],
    exactShares: {},
    percentShares: {},
    ...overrides,
  }
}

function errorsFor(overrides: Partial<ExpenseFormValues>) {
  const result = validateExpenseForm(form(overrides), SAMPLE_MEMBERS, TODAY)
  if (result.ok) throw new Error('expected validation to fail')
  return result.errors
}

describe('validateExpenseForm', () => {
  it('accepts a valid equal split and returns paise', () => {
    const result = validateExpenseForm(form(), SAMPLE_MEMBERS, TODAY)
    expect(result).toEqual({
      ok: true,
      expense: {
        description: 'Dinner', amount: 10000, paidBy: 'm1', date: '2026-03-15', category: 'Food',
        split: { type: 'equal', memberIds: ['m1', 'm2', 'm3'] },
      },
    })
  })

  it('requires a description', () => {
    expect(errorsFor({ description: '   ' }).description).toBe('Description is required')
  })

  it('rejects descriptions over 60 characters', () => {
    expect(errorsFor({ description: 'x'.repeat(61) }).description).toBe('Description must be 60 characters or fewer')
    expect(validateExpenseForm(form({ description: 'x'.repeat(60) }), SAMPLE_MEMBERS, TODAY).ok).toBe(true)
  })

  it('shows the required message for a negative amount', () => {
    expect(errorsFor({ amount: '-50' }).amount).toBe('Amount must be more than ₹0')
  })

  it('rejects a zero amount', () => {
    expect(errorsFor({ amount: '0' }).amount).toBe('Amount must be more than ₹0')
    expect(errorsFor({ amount: '0.00' }).amount).toBe('Amount must be more than ₹0')
  })

  it('requires an amount', () => {
    expect(errorsFor({ amount: '' }).amount).toBe('Amount is required')
  })

  it('rejects amounts above ₹10,00,000', () => {
    expect(errorsFor({ amount: '1000000.01' }).amount).toBe('Amount cannot be more than ₹10,00,000.00')
    expect(validateExpenseForm(form({ amount: '1000000' }), SAMPLE_MEMBERS, TODAY).ok).toBe(true)
  })

  it('rejects more than two decimals', () => {
    expect(errorsFor({ amount: '10.123' }).amount).toBe('Amount can have at most 2 decimal places')
  })

  it('rejects future dates but allows today', () => {
    expect(errorsFor({ date: '2026-03-21' }).date).toBe('Date cannot be in the future')
    expect(validateExpenseForm(form({ date: TODAY }), SAMPLE_MEMBERS, TODAY).ok).toBe(true)
    expect(errorsFor({ date: '' }).date).toBe('Date is required')
    expect(errorsFor({ date: '2026-02-30' }).date).toBe('Enter a valid date')
  })

  it('requires a payer who is a trip member', () => {
    expect(errorsFor({ paidBy: '' }).paidBy).toBe('Choose who paid')
    expect(errorsFor({ paidBy: 'stranger' }).paidBy).toBe('Choose a trip member')
  })

  it('requires a valid category', () => {
    expect(errorsFor({ category: '' }).category).toBe('Choose a category')
    expect(errorsFor({ category: 'Shopping' }).category).toMatch(/must be one of/)
  })

  it('requires at least one member in an equal split', () => {
    expect(errorsFor({ equalMemberIds: [] }).split).toBe('Select at least one member')
  })

  it('reports every broken field at once', () => {
    const errors = errorsFor({ description: '', amount: '-1', paidBy: '', category: '', date: '2099-01-01', equalMemberIds: [] })
    expect(Object.keys(errors).filter((k) => k !== 'shares').sort()).toEqual(
      ['amount', 'category', 'date', 'description', 'paidBy', 'split'],
    )
  })

  describe('exact split', () => {
    it('shows how much is left to assign', () => {
      expect(errorsFor({ amount: '100', splitType: 'exact', exactShares: { m1: '50', m2: '37.50' } }).split).toBe(
        '₹12.50 left to assign',
      )
    })

    it('shows how much is over', () => {
      expect(errorsFor({ amount: '100', splitType: 'exact', exactShares: { m1: '60', m2: '50' } }).split).toBe(
        '₹10.00 over the amount',
      )
    })

    it('rejects negative shares per member', () => {
      const errors = errorsFor({ amount: '100', splitType: 'exact', exactShares: { m1: '-10', m2: '110' } })
      expect(errors.shares.m1).toBe('Must be ₹0 or more')
    })

    it('accepts shares that match exactly, dropping zero shares', () => {
      const result = validateExpenseForm(
        form({ amount: '100', splitType: 'exact', exactShares: { m1: '62.50', m2: '37.50', m3: '0' } }),
        SAMPLE_MEMBERS,
        TODAY,
      )
      expect(result.ok && result.expense.split).toEqual({ type: 'exact', shares: { m1: 6250, m2: 3750 } })
    })
  })

  describe('percent split', () => {
    it('requires a total of exactly 100', () => {
      expect(errorsFor({ splitType: 'percent', percentShares: { m1: '50', m2: '49.99' } }).split).toBe(
        'Percentages must add up to 100% (0.01% left to assign)',
      )
      expect(errorsFor({ splitType: 'percent', percentShares: { m1: '60', m2: '50' } }).split).toBe(
        'Percentages must add up to 100% (10% over 100%)',
      )
    })

    it('rejects values outside 0–100 or with more than 2 decimals', () => {
      expect(errorsFor({ splitType: 'percent', percentShares: { m1: '101' } }).shares.m1).toBe('Must be between 0 and 100')
      expect(errorsFor({ splitType: 'percent', percentShares: { m1: '-1', m2: '101' } }).shares.m1).toBe('Must be between 0 and 100')
      expect(errorsFor({ splitType: 'percent', percentShares: { m1: '33.333' } }).shares.m1).toBe('At most 2 decimal places')
    })

    it('accepts percentages that add up to 100', () => {
      const result = validateExpenseForm(
        form({ splitType: 'percent', percentShares: { m1: '33.33', m2: '33.33', m3: '33.34' } }),
        SAMPLE_MEMBERS,
        TODAY,
      )
      expect(result.ok && result.expense.split).toEqual({ type: 'percent', shares: { m1: 33.33, m2: 33.33, m3: 33.34 } })
    })
  })
})
