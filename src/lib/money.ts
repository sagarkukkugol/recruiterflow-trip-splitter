import type { Paise } from '../types'

/** ₹10,00,000 expressed in paise. */
export const MAX_AMOUNT_PAISE: Paise = 10_00_000 * 100

export type ParseFailure = 'empty' | 'invalid' | 'negative' | 'too_many_decimals'

export type ParseResult =
  | { ok: true; value: number }
  | { ok: false; reason: ParseFailure }

// Optional minus, then digits with an optional decimal part, or ".5" style.
const DECIMAL_PATTERN = /^(-?)(\d+)?(?:\.(\d*))?$/

/**
 * Parses a decimal string into an integer number of hundredths, without ever
 * going through floating point. Used for rupees -> paise and percent -> basis points.
 * Zero and negative inputs parse successfully as numbers except that negatives
 * are reported with reason "negative" so the caller can show the right message.
 */
export function parseHundredths(input: string): ParseResult {
  const text = input.trim().replace(/,/g, '')
  if (text === '') return { ok: false, reason: 'empty' }

  const match = DECIMAL_PATTERN.exec(text)
  if (!match) return { ok: false, reason: 'invalid' }

  const [, sign = '', whole = '', fraction = ''] = match
  if (whole === '' && fraction === '') return { ok: false, reason: 'invalid' }
  if (sign === '-' && /[1-9]/.test(whole + fraction)) return { ok: false, reason: 'negative' }
  if (fraction.length > 2) return { ok: false, reason: 'too_many_decimals' }

  const value = Number(whole || '0') * 100 + Number(fraction.padEnd(2, '0'))
  if (!Number.isSafeInteger(value)) return { ok: false, reason: 'invalid' }
  return { ok: true, value }
}

/** "1,250.50" -> 125050 paise. */
export function parseRupeesToPaise(input: string): ParseResult {
  return parseHundredths(input)
}

/**
 * Converts a stored percent (a JSON number such as 33.33) to integer basis
 * points (3333). Returns null if it has more than two decimals.
 */
export function percentToBasisPoints(percent: number): number | null {
  if (!Number.isFinite(percent)) return null
  const scaled = Math.round(percent * 100)
  // 33.33 * 100 is 3332.9999999999995 in floating point, so compare with a tolerance.
  if (Math.abs(percent * 100 - scaled) > 1e-6) return null
  return scaled
}

/** Groups an integer string the Indian way: 1234567 -> 12,34,567. */
function groupIndian(digits: string): string {
  if (digits.length <= 3) return digits
  const lastThree = digits.slice(-3)
  const rest = digits.slice(0, -3)
  return `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${lastThree}`
}

/** 10000000 -> "₹1,00,000.00". Negative values get a leading minus. */
export function formatPaise(paise: Paise): string {
  const sign = paise < 0 ? '-' : ''
  const abs = Math.abs(paise)
  const rupees = Math.floor(abs / 100)
  const rest = abs % 100
  return `${sign}₹${groupIndian(String(rupees))}.${String(rest).padStart(2, '0')}`
}

/** 125050 -> "1250.50", used to prefill or describe form values. */
export function paiseToInputString(paise: Paise): string {
  const rupees = Math.floor(Math.abs(paise) / 100)
  const rest = Math.abs(paise) % 100
  return `${paise < 0 ? '-' : ''}${rupees}.${String(rest).padStart(2, '0')}`
}

/** 3333 basis points -> "33.33". */
export function formatBasisPoints(bp: number): string {
  const sign = bp < 0 ? '-' : ''
  const abs = Math.abs(bp)
  const whole = Math.floor(abs / 100)
  const rest = abs % 100
  return rest === 0 ? `${sign}${whole}` : `${sign}${whole}.${String(rest).padStart(2, '0').replace(/0$/, '')}`
}
