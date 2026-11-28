import { describe, expect, it } from 'vitest'
import { computeShares, splitByPercent, splitEqually, splitExact } from './split'

const ORDER = ['m1', 'm2', 'm3', 'm4', 'm5']
const sum = (shares: Map<string, number>) => [...shares.values()].reduce((a, b) => a + b, 0)

describe('splitEqually', () => {
  it('splits ₹100 between 3 people as ₹33.34 + ₹33.33 + ₹33.33', () => {
    const shares = splitEqually(10000, ['m1', 'm2', 'm3'], ORDER)
    expect([...shares.entries()]).toEqual([
      ['m1', 3334],
      ['m2', 3333],
      ['m3', 3333],
    ])
    expect(sum(shares)).toBe(10000)
  })

  it('gives leftover paise in member order, regardless of selection order', () => {
    const shares = splitEqually(10001, ['m5', 'm3', 'm1'], ORDER)
    expect(Object.fromEntries(shares)).toEqual({ m1: 3334, m3: 3334, m5: 3333 })
    expect(sum(shares)).toBe(10001)
  })

  it('splits evenly with no leftover', () => {
    expect(Object.fromEntries(splitEqually(2400000, ORDER, ORDER))).toEqual({
      m1: 480000, m2: 480000, m3: 480000, m4: 480000, m5: 480000,
    })
  })

  it('never loses or invents a paisa for many awkward amounts', () => {
    for (let amount = 1; amount < 500; amount += 7) {
      for (let n = 1; n <= 5; n += 1) {
        expect(sum(splitEqually(amount, ORDER.slice(0, n), ORDER))).toBe(amount)
      }
    }
  })

  it('ignores duplicate member ids', () => {
    expect(Object.fromEntries(splitEqually(100, ['m1', 'm1', 'm2'], ORDER))).toEqual({ m1: 50, m2: 50 })
  })
})

describe('splitExact', () => {
  it('uses the entered paise as they are', () => {
    expect(Object.fromEntries(splitExact({ m3: 350000, m4: 350000, m5: 350000 }, ORDER))).toEqual({
      m3: 350000, m4: 350000, m5: 350000,
    })
  })
})

describe('splitByPercent (largest remainder method)', () => {
  it('splits round percentages exactly', () => {
    expect(Object.fromEntries(splitByPercent(200000, { m5: 5000, m1: 2500, m2: 2500 }, ORDER))).toEqual({
      m1: 50000, m2: 50000, m5: 100000,
    })
  })

  it('handles the sample airport cab: ₹1,499.99 at 33.33 / 33.33 / 33.34', () => {
    // Exact shares: 49994.67, 49994.67, 50009.67 -> floors sum to 149997, 2 paise left.
    // Remainders .6667, .6667, .6666 -> m1 and m2 get the extra paise.
    const shares = splitByPercent(149999, { m1: 3333, m2: 3333, m3: 3334 }, ORDER)
    expect(Object.fromEntries(shares)).toEqual({ m1: 49995, m2: 49995, m3: 50009 })
    expect(sum(shares)).toBe(149999)
  })

  it('breaks remainder ties by member order', () => {
    // 3 paise at 1/3 each: every remainder is equal, so m1 gets the extra one.
    const shares = splitByPercent(100, { m3: 3333, m2: 3333, m1: 3334 }, ORDER)
    expect(sum(shares)).toBe(100)
    expect(Object.fromEntries(shares)).toEqual({ m1: 34, m2: 33, m3: 33 })
  })

  it('always sums to the amount', () => {
    const bp = { m1: 1234, m2: 4321, m3: 2222, m4: 2223 }
    for (let amount = 1; amount < 2000; amount += 13) {
      expect(sum(splitByPercent(amount, bp, ORDER))).toBe(amount)
    }
  })
})

describe('computeShares', () => {
  it('routes each split type to the right function', () => {
    expect(sum(computeShares({ amount: 10000, split: { type: 'equal', memberIds: ['m1', 'm2', 'm3'] } }, ORDER))).toBe(10000)
    expect(Object.fromEntries(computeShares({ amount: 100, split: { type: 'percent', shares: { m1: 33.33, m2: 66.67 } } }, ORDER))).toEqual({
      m1: 33, m2: 67,
    })
  })
})
