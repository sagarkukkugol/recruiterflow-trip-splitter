import type { Expense, Paise, Split } from '../types'
import { percentToBasisPoints } from './money'

/**
 * LEFTOVER-PAISA RULE (used everywhere):
 * When an amount cannot be divided exactly, the extra paise go one each to the
 * participants in trip-member order (Aarav, Diya, Kabir, Meera, Rohan). For
 * percentage splits the extra paise go first to whoever has the largest
 * fractional remainder; ties are broken by the same member order.
 */

/** Orders ids by their position in the member list; unknown ids go last, by id. */
export function orderByMembers(ids: string[], memberOrder: readonly string[]): string[] {
  const position = (id: string) => {
    const index = memberOrder.indexOf(id)
    return index === -1 ? Number.MAX_SAFE_INTEGER : index
  }
  return [...new Set(ids)].sort((a, b) => position(a) - position(b) || a.localeCompare(b))
}

/** ₹100 between 3 -> 3334, 3333, 3333. The first `remainder` people get one extra paisa. */
export function splitEqually(
  amount: Paise,
  memberIds: string[],
  memberOrder: readonly string[],
): Map<string, Paise> {
  const ordered = orderByMembers(memberIds, memberOrder)
  const shares = new Map<string, Paise>()
  if (ordered.length === 0) return shares

  const base = Math.floor(amount / ordered.length)
  const remainder = amount - base * ordered.length
  ordered.forEach((id, index) => {
    shares.set(id, base + (index < remainder ? 1 : 0))
  })
  return shares
}

/** Exact shares are already in paise, so they are used as they are. */
export function splitExact(shares: Record<string, number>, memberOrder: readonly string[]): Map<string, Paise> {
  const result = new Map<string, Paise>()
  for (const id of orderByMembers(Object.keys(shares), memberOrder)) {
    result.set(id, shares[id] ?? 0)
  }
  return result
}

/**
 * Largest remainder method on integers. Percentages are converted to basis
 * points (1% = 100 bp, total 10000), so share = amount * bp / 10000 exactly.
 * 1. Give everyone the floor of their exact share.
 * 2. Hand the leftover paise to the largest remainders (ties: member order).
 */
export function splitByPercent(
  amount: Paise,
  basisPoints: Record<string, number>,
  memberOrder: readonly string[],
): Map<string, Paise> {
  const ordered = orderByMembers(Object.keys(basisPoints), memberOrder)
  const rows = ordered.map((id, order) => {
    const product = amount * (basisPoints[id] ?? 0)
    return { id, order, floor: Math.floor(product / 10000), remainder: product % 10000 }
  })

  let leftover = amount - rows.reduce((sum, row) => sum + row.floor, 0)
  const byRemainder = [...rows].sort((a, b) => b.remainder - a.remainder || a.order - b.order)
  const extra = new Set<string>()
  for (const row of byRemainder) {
    if (leftover <= 0) break
    extra.add(row.id)
    leftover -= 1
  }

  const result = new Map<string, Paise>()
  for (const row of rows) result.set(row.id, row.floor + (extra.has(row.id) ? 1 : 0))
  return result
}

/** Converts a stored percent split into basis points, or null if any value is malformed. */
export function percentSharesToBasisPoints(shares: Record<string, number>): Record<string, number> | null {
  const result: Record<string, number> = {}
  for (const [id, percent] of Object.entries(shares)) {
    const bp = percentToBasisPoints(percent)
    if (bp === null) return null
    result[id] = bp
  }
  return result
}

/** Each participant's share of one expense, in paise. Always sums to the expense amount for valid expenses. */
export function computeShares(
  expense: Pick<Expense, 'amount' | 'split'>,
  memberOrder: readonly string[],
): Map<string, Paise> {
  const split: Split = expense.split
  switch (split.type) {
    case 'equal':
      return splitEqually(expense.amount, split.memberIds, memberOrder)
    case 'exact':
      return splitExact(split.shares, memberOrder)
    case 'percent': {
      const bp = percentSharesToBasisPoints(split.shares) ?? {}
      return splitByPercent(expense.amount, bp, memberOrder)
    }
  }
}
