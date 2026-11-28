import { CATEGORIES, type Category, type Expense, type Split } from '../types'
import { isValidIsoDate } from './dates'
import { MAX_AMOUNT_PAISE } from './money'
import { percentSharesToBasisPoints } from './split'

/**
 * Turns unknown data (from localStorage or the sample JSON) into a typed
 * Expense, or returns null if anything about it is wrong. Uses type guards
 * instead of `as` casts so TypeScript can check every step.
 */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function isCategory(value: unknown): value is Category {
  return CATEGORIES.some((c) => c === value)
}

function parseNumberRecord(value: unknown): Record<string, number> | null {
  if (!isRecord(value)) return null
  const result: Record<string, number> = {}
  for (const [key, entry] of Object.entries(value)) {
    if (typeof entry !== 'number' || !Number.isFinite(entry)) return null
    result[key] = entry
  }
  return result
}

export function parseSplit(value: unknown, amount: number, memberIds: readonly string[]): Split | null {
  if (!isRecord(value)) return null
  const known = (id: string) => memberIds.includes(id)

  if (value.type === 'equal') {
    const ids = value.memberIds
    if (!Array.isArray(ids) || ids.length === 0) return null
    const strings = ids.filter((id): id is string => typeof id === 'string')
    if (strings.length !== ids.length || !strings.every(known)) return null
    return { type: 'equal', memberIds: strings }
  }

  if (value.type === 'exact') {
    const shares = parseNumberRecord(value.shares)
    if (!shares) return null
    const entries = Object.entries(shares)
    if (entries.length === 0) return null
    if (!entries.every(([id, paise]) => known(id) && Number.isSafeInteger(paise) && paise >= 0)) return null
    if (entries.reduce((sum, [, paise]) => sum + paise, 0) !== amount) return null
    return { type: 'exact', shares }
  }

  if (value.type === 'percent') {
    const shares = parseNumberRecord(value.shares)
    if (!shares || Object.keys(shares).length === 0) return null
    const bp = percentSharesToBasisPoints(shares)
    if (!bp) return null
    const entries = Object.entries(bp)
    if (!entries.every(([id, p]) => known(id) && p >= 0 && p <= 10000)) return null
    if (entries.reduce((sum, [, p]) => sum + p, 0) !== 10000) return null
    return { type: 'percent', shares }
  }

  return null
}

export function parseExpense(value: unknown, memberIds: readonly string[]): Expense | null {
  if (!isRecord(value)) return null
  const { id, description, amount, paidBy, date, category, split } = value

  if (typeof id !== 'string' || id === '') return null
  if (typeof description !== 'string' || description.trim() === '' || description.length > 60) return null
  if (typeof amount !== 'number' || !Number.isSafeInteger(amount) || amount <= 0 || amount > MAX_AMOUNT_PAISE) return null
  if (typeof paidBy !== 'string' || !memberIds.includes(paidBy)) return null
  if (typeof date !== 'string' || !isValidIsoDate(date)) return null
  if (!isCategory(category)) return null

  const parsedSplit = parseSplit(split, amount, memberIds)
  if (!parsedSplit) return null

  return { id, description, amount, paidBy, date, category, split: parsedSplit }
}

/** Parses a whole list; any bad item (or duplicate id) makes the whole list invalid. */
export function parseExpenseList(value: unknown, memberIds: readonly string[]): Expense[] | null {
  if (!Array.isArray(value)) return null
  const result: Expense[] = []
  const seen = new Set<string>()
  for (const item of value) {
    const expense = parseExpense(item, memberIds)
    if (!expense || seen.has(expense.id)) return null
    seen.add(expense.id)
    result.push(expense)
  }
  return result
}
