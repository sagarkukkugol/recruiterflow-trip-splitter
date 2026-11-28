import { describe, expect, it } from 'vitest'
import { formatBasisPoints, formatPaise, parseRupeesToPaise, percentToBasisPoints } from './money'

describe('parseRupeesToPaise', () => {
  it.each([
    ['1250.50', 125050],
    ['1,250.5', 125050],
    ['100', 10000],
    ['0.01', 1],
    ['.5', 50],
    ['  42  ', 4200],
    ['1000000', 100000000],
  ])('parses %s to %i paise', (input, expected) => {
    expect(parseRupeesToPaise(input)).toEqual({ ok: true, value: expected })
  })

  it('reports why parsing failed', () => {
    expect(parseRupeesToPaise('')).toEqual({ ok: false, reason: 'empty' })
    expect(parseRupeesToPaise('abc')).toEqual({ ok: false, reason: 'invalid' })
    expect(parseRupeesToPaise('1.2.3')).toEqual({ ok: false, reason: 'invalid' })
    expect(parseRupeesToPaise('-5')).toEqual({ ok: false, reason: 'negative' })
    expect(parseRupeesToPaise('-5.123')).toEqual({ ok: false, reason: 'negative' })
    expect(parseRupeesToPaise('1.234')).toEqual({ ok: false, reason: 'too_many_decimals' })
  })

  it('avoids floating point errors (0.29 * 100 = 28.999... in JS)', () => {
    expect(parseRupeesToPaise('0.29')).toEqual({ ok: true, value: 29 })
    expect(parseRupeesToPaise('1.13')).toEqual({ ok: true, value: 113 })
  })
})

describe('formatPaise', () => {
  it('uses Indian digit grouping with two decimals', () => {
    expect(formatPaise(10000000)).toBe('₹1,00,000.00')
    expect(formatPaise(125050)).toBe('₹1,250.50')
    expect(formatPaise(100000000)).toBe('₹10,00,000.00')
    expect(formatPaise(1234567890)).toBe('₹1,23,45,678.90')
    expect(formatPaise(5)).toBe('₹0.05')
    expect(formatPaise(0)).toBe('₹0.00')
    expect(formatPaise(-1250)).toBe('-₹12.50')
  })
})

describe('percent helpers', () => {
  it('converts percentages with up to 2 decimals to basis points', () => {
    expect(percentToBasisPoints(33.33)).toBe(3333)
    expect(percentToBasisPoints(50)).toBe(5000)
    expect(percentToBasisPoints(0.07)).toBe(7)
    expect(percentToBasisPoints(33.333)).toBeNull()
  })

  it('formats basis points', () => {
    expect(formatBasisPoints(3333)).toBe('33.33')
    expect(formatBasisPoints(5000)).toBe('50')
    expect(formatBasisPoints(1250)).toBe('12.5')
  })
})
