import type { Expense, Member } from '../types'
import { parseExpenseList } from '../lib/expenseSchema'
import raw from './sample-data.json'

export const SAMPLE_MEMBERS: Member[] = raw.members

/**
 * The JSON import is loosely typed (split.type is just `string`), so it goes
 * through the same parser as localStorage data. That gives us real `Expense`
 * types without an `as` cast, and fails loudly if the sample is ever edited badly.
 */
function loadSampleExpenses(): Expense[] {
  const parsed = parseExpenseList(raw.expenses, SAMPLE_MEMBERS.map((m) => m.id))
  if (!parsed) throw new Error('sample-data.json does not match the Expense shape')
  return parsed
}

export const SAMPLE_EXPENSES: Expense[] = loadSampleExpenses()
