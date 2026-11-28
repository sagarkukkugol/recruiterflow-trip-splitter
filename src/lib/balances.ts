import type { Expense, Member, Paise } from '../types'
import { computeShares } from './split'

export interface MemberBalance {
  member: Member
  /** Positive: gets money back. Negative: owes money. */
  balance: Paise
}

/** Balance = total paid - total of the member's shares. Sums to exactly 0. */
export function calculateBalances(members: Member[], expenses: Expense[]): MemberBalance[] {
  const order = members.map((m) => m.id)
  const totals = new Map<string, Paise>(order.map((id) => [id, 0]))
  const add = (id: string, delta: Paise) => totals.set(id, (totals.get(id) ?? 0) + delta)

  for (const expense of expenses) {
    add(expense.paidBy, expense.amount)
    for (const [id, share] of computeShares(expense, order)) add(id, -share)
  }

  return members.map((member) => ({ member, balance: totals.get(member.id) ?? 0 }))
}

export type BalanceStatus =
  | { kind: 'gets_back'; amount: Paise }
  | { kind: 'owes'; amount: Paise }
  | { kind: 'settled' }

export function balanceStatus(balance: Paise): BalanceStatus {
  if (balance > 0) return { kind: 'gets_back', amount: balance }
  if (balance < 0) return { kind: 'owes', amount: -balance }
  return { kind: 'settled' }
}
