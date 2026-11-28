import type { Category, Expense, Member, Paise } from '../types'

export type CategoryFilter = Category | 'All'

/** Newest date first. Same-day expenses keep their original (insertion) order reversed, so the latest added shows first. */
export function sortNewestFirst(expenses: Expense[]): Expense[] {
  return expenses
    .map((expense, index) => ({ expense, index }))
    .sort((a, b) => b.expense.date.localeCompare(a.expense.date) || b.index - a.index)
    .map(({ expense }) => expense)
}

export function filterByCategory(expenses: Expense[], category: CategoryFilter): Expense[] {
  return category === 'All' ? expenses : expenses.filter((e) => e.category === category)
}

export function totalAmount(expenses: Expense[]): Paise {
  return expenses.reduce((sum, e) => sum + e.amount, 0)
}

export function describeSplit(expense: Expense): string {
  const { split } = expense
  const count = split.type === 'equal' ? new Set(split.memberIds).size : Object.keys(split.shares).length
  const people = `${count} ${count === 1 ? 'person' : 'people'}`
  switch (split.type) {
    case 'equal':
      return `Equally, ${people}`
    case 'exact':
      return `Exact amounts, ${people}`
    case 'percent':
      return `Percentages, ${people}`
  }
}

export function memberName(members: Member[], id: string): string {
  return members.find((m) => m.id === id)?.name ?? 'Unknown'
}

/** "2026-03-12" -> "12 Mar 2026", without timezone conversions. */
export function formatDate(isoDate: string): string {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const [year, month, day] = isoDate.split('-')
  const name = months[Number(month) - 1]
  if (!year || !day || !name) return isoDate
  return `${Number(day)} ${name} ${year}`
}
