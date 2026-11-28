import type { Expense } from '../types'
import { parseExpenseList } from './expenseSchema'

export const STORAGE_KEY = 'trip-splitter:expenses:v1'

/** The subset of the Storage API we use; lets tests pass a fake. */
export type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem'>

export type LoadResult =
  | { source: 'storage'; expenses: Expense[] }
  | { source: 'sample'; expenses: Expense[]; reason: 'empty' | 'corrupt' | 'invalid' | 'unavailable' }

/**
 * Reads saved expenses. Falls back to the sample data when nothing is saved,
 * the JSON cannot be parsed, or the parsed data is not a valid expense list.
 * It never writes, so loading can never destroy saved data.
 */
export function loadExpenses(
  storage: KeyValueStorage | undefined,
  memberIds: readonly string[],
  sample: Expense[],
): LoadResult {
  if (!storage) return { source: 'sample', expenses: sample, reason: 'unavailable' }

  let text: string | null
  try {
    text = storage.getItem(STORAGE_KEY)
  } catch {
    return { source: 'sample', expenses: sample, reason: 'unavailable' }
  }
  if (text === null) return { source: 'sample', expenses: sample, reason: 'empty' }

  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return { source: 'sample', expenses: sample, reason: 'corrupt' }
  }

  const expenses = parseExpenseList(data, memberIds)
  if (!expenses) return { source: 'sample', expenses: sample, reason: 'invalid' }
  return { source: 'storage', expenses }
}

/** Writes expenses. Returns false (instead of throwing) if storage is full or blocked. */
export function saveExpenses(storage: KeyValueStorage | undefined, expenses: Expense[]): boolean {
  if (!storage) return false
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(expenses))
    return true
  } catch {
    return false
  }
}

/** window.localStorage, or undefined where it is unavailable (some private modes throw on access). */
export function getBrowserStorage(): KeyValueStorage | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage
  } catch {
    return undefined
  }
}
