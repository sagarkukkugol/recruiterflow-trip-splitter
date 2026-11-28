export interface Member {
  id: string
  name: string
}

export const CATEGORIES = ['Food', 'Travel', 'Stay', 'Activities', 'Other'] as const
export type Category = (typeof CATEGORIES)[number]

/** Money is always an integer number of paise. ₹1 = 100 paise. */
export type Paise = number

export interface EqualSplit {
  type: 'equal'
  memberIds: string[]
}

export interface ExactSplit {
  type: 'exact'
  /** Paise per member. */
  shares: Record<string, number>
}

export interface PercentSplit {
  type: 'percent'
  /** Percent per member, up to 2 decimals, summing to 100. */
  shares: Record<string, number>
}

export type Split = EqualSplit | ExactSplit | PercentSplit
export type SplitType = Split['type']

export interface Expense {
  id: string
  description: string
  amount: Paise
  paidBy: string
  /** YYYY-MM-DD */
  date: string
  category: Category
  split: Split
}

/** An expense before the app has given it an id. */
export type NewExpense = Omit<Expense, 'id'>
