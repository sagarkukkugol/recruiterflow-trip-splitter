import { describe, expect, it } from 'vitest'
import { SAMPLE_EXPENSES } from '../data/sampleData'
import { describeSplit, filterByCategory, formatDate, sortNewestFirst, totalAmount } from './expenses'

describe('expense list helpers', () => {
  it('sorts newest date first', () => {
    expect(sortNewestFirst(SAMPLE_EXPENSES).map((e) => e.date)).toEqual([
      '2026-03-15', '2026-03-14', '2026-03-13', '2026-03-13', '2026-03-12', '2026-03-12',
    ])
  })

  it('filters by category and totals the result', () => {
    const food = filterByCategory(SAMPLE_EXPENSES, 'Food')
    expect(food.map((e) => e.id)).toEqual(['e2', 'e5'])
    expect(totalAmount(food)).toBe(425000)
    expect(filterByCategory(SAMPLE_EXPENSES, 'All')).toHaveLength(6)
    expect(filterByCategory(SAMPLE_EXPENSES, 'Other')).toEqual([])
  })

  it('describes splits', () => {
    expect(SAMPLE_EXPENSES.map(describeSplit)).toEqual([
      'Equally, 5 people', 'Equally, 4 people', 'Exact amounts, 3 people',
      'Percentages, 3 people', 'Equally, 3 people', 'Percentages, 3 people',
    ])
  })

  it('formats dates without timezone shifts', () => {
    expect(formatDate('2026-03-12')).toBe('12 Mar 2026')
  })
})
