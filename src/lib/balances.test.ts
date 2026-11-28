import { describe, expect, it } from 'vitest'
import { SAMPLE_EXPENSES, SAMPLE_MEMBERS } from '../data/sampleData'
import type { Expense } from '../types'
import { balanceStatus, calculateBalances } from './balances'

const total = (balances: { balance: number }[]) => balances.reduce((s, b) => s + b.balance, 0)
const byName = (balances: ReturnType<typeof calculateBalances>) =>
  Object.fromEntries(balances.map((b) => [b.member.name, b.balance]))

describe('calculateBalances', () => {
  it('computes the sample trip balances exactly', () => {
    const balances = calculateBalances(SAMPLE_MEMBERS, SAMPLE_EXPENSES)
    expect(byName(balances)).toEqual({
      Aarav: 1855420, // gets back ₹18,554.20
      Diya: -369578, // owes ₹3,695.78
      Kabir: 55408, // gets back ₹554.08
      Meera: -811250, // owes ₹8,112.50
      Rohan: -730000, // owes ₹7,300.00
    })
    expect(total(balances)).toBe(0)
  })

  it('lets the payer stay out of the split (groceries for others)', () => {
    const groceries: Expense = {
      id: 'x', description: 'Groceries', amount: 100000, paidBy: 'm4', date: '2026-03-14', category: 'Food',
      split: { type: 'equal', memberIds: ['m1', 'm2', 'm3'] },
    }
    expect(byName(calculateBalances(SAMPLE_MEMBERS, [groceries]))).toEqual({
      Aarav: -33334, Diya: -33333, Kabir: -33333, Meera: 100000, Rohan: 0,
    })
  })

  it('sums to zero even with leftover paise', () => {
    const expenses: Expense[] = [
      { id: 'a', description: 'A', amount: 10001, paidBy: 'm2', date: '2026-01-01', category: 'Other', split: { type: 'equal', memberIds: ['m1', 'm3', 'm5'] } },
      { id: 'b', description: 'B', amount: 777, paidBy: 'm5', date: '2026-01-02', category: 'Other', split: { type: 'percent', shares: { m1: 12.34, m2: 43.21, m4: 44.45 } } },
    ]
    expect(total(calculateBalances(SAMPLE_MEMBERS, expenses))).toBe(0)
  })

  it('is all zero with no expenses', () => {
    expect(calculateBalances(SAMPLE_MEMBERS, []).every((b) => b.balance === 0)).toBe(true)
  })
})

describe('balanceStatus', () => {
  it('describes positive, negative and zero balances', () => {
    expect(balanceStatus(500)).toEqual({ kind: 'gets_back', amount: 500 })
    expect(balanceStatus(-500)).toEqual({ kind: 'owes', amount: 500 })
    expect(balanceStatus(0)).toEqual({ kind: 'settled' })
  })
})
