import { describe, expect, it } from 'vitest'
import { SAMPLE_EXPENSES, SAMPLE_MEMBERS } from '../data/sampleData'
import { expenseAdded, expenseDeleted } from '../store/expensesSlice'
import { createAppStore, persistExpenses } from '../store'
import type { Expense } from '../types'
import { loadExpenses, saveExpenses, STORAGE_KEY, type KeyValueStorage } from './storage'

const IDS = SAMPLE_MEMBERS.map((m) => m.id)

function fakeStorage(initial?: string) {
  const data = new Map<string, string>()
  if (initial !== undefined) data.set(STORAGE_KEY, initial)
  let writes = 0
  const storage: KeyValueStorage = {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      writes += 1
      data.set(key, value)
    },
  }
  return { storage, data, writes: () => writes }
}

const saved: Expense[] = [
  { id: 'z1', description: 'Chai', amount: 6000, paidBy: 'm2', date: '2026-03-16', category: 'Food', split: { type: 'equal', memberIds: ['m1', 'm2'] } },
]

describe('loadExpenses', () => {
  it('restores valid saved data', () => {
    const { storage } = fakeStorage(JSON.stringify(saved))
    expect(loadExpenses(storage, IDS, SAMPLE_EXPENSES)).toEqual({ source: 'storage', expenses: saved })
  })

  it('restores an intentionally empty list instead of bringing the sample back', () => {
    const { storage } = fakeStorage('[]')
    expect(loadExpenses(storage, IDS, SAMPLE_EXPENSES)).toEqual({ source: 'storage', expenses: [] })
  })

  it('starts from the sample data when storage is empty', () => {
    const { storage } = fakeStorage()
    expect(loadExpenses(storage, IDS, SAMPLE_EXPENSES)).toEqual({ source: 'sample', expenses: SAMPLE_EXPENSES, reason: 'empty' })
  })

  it('recovers from corrupt JSON', () => {
    const { storage } = fakeStorage('{not json')
    expect(loadExpenses(storage, IDS, SAMPLE_EXPENSES)).toMatchObject({ source: 'sample', reason: 'corrupt' })
  })

  it.each([
    ['not an array', { expenses: [] }],
    ['amount in rupees with decimals', [{ ...saved[0], amount: 60.5 }]],
    ['unknown member', [{ ...saved[0], paidBy: 'm9' }]],
    ['unknown category', [{ ...saved[0], category: 'Shopping' }]],
    ['bad date', [{ ...saved[0], date: '16/03/2026' }]],
    ['exact shares not adding up', [{ ...saved[0], split: { type: 'exact', shares: { m1: 1 } } }]],
    ['percent not adding to 100', [{ ...saved[0], split: { type: 'percent', shares: { m1: 50 } } }]],
    ['unknown split type', [{ ...saved[0], split: { type: 'weird' } }]],
    ['duplicate ids', [saved[0], saved[0]]],
  ])('recovers from invalid stored data: %s', (_name, data) => {
    const { storage } = fakeStorage(JSON.stringify(data))
    expect(loadExpenses(storage, IDS, SAMPLE_EXPENSES)).toMatchObject({ source: 'sample', reason: 'invalid' })
  })

  it('falls back when storage throws on read', () => {
    const storage: KeyValueStorage = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => undefined,
    }
    expect(loadExpenses(storage, IDS, SAMPLE_EXPENSES)).toMatchObject({ source: 'sample', reason: 'unavailable' })
  })

  it('never writes while loading', () => {
    const fake = fakeStorage('{not json')
    loadExpenses(fake.storage, IDS, SAMPLE_EXPENSES)
    expect(fake.writes()).toBe(0)
  })
})

describe('persistExpenses', () => {
  it('saves after add and delete, and survives a "reload"', () => {
    const fake = fakeStorage()
    const store = createAppStore({ expenses: loadExpenses(fake.storage, IDS, SAMPLE_EXPENSES).expenses })
    persistExpenses(store, fake.storage)
    expect(fake.writes()).toBe(0)

    store.dispatch(expenseDeleted('e1'))
    store.dispatch(expenseAdded({ description: 'Chai', amount: 6000, paidBy: 'm2', date: '2026-03-16', category: 'Food', split: { type: 'equal', memberIds: ['m1'] } }))
    expect(fake.writes()).toBe(2)

    // Simulate a reload: a new store reading the same storage.
    const reloaded = loadExpenses(fake.storage, IDS, SAMPLE_EXPENSES)
    expect(reloaded.source).toBe('storage')
    expect(reloaded.expenses.map((e) => e.description)).toEqual([
      'Beach shack dinner', 'Scuba diving', 'Scooter rental', 'Groceries', 'Airport cab', 'Chai',
    ])
  })

  it('does not throw when storage is full', () => {
    const storage: KeyValueStorage = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError')
      },
    }
    expect(saveExpenses(storage, saved)).toBe(false)
  })
})
