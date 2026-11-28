import { CATEGORIES, type Member, type NewExpense, type Split, type SplitType } from '../types'
import { isCategory } from './expenseSchema'
import { isValidIsoDate } from './dates'
import { formatBasisPoints, formatPaise, MAX_AMOUNT_PAISE, parseHundredths, parseRupeesToPaise } from './money'

export const DESCRIPTION_MAX = 60

/** Raw form values exactly as the user typed them (strings), before parsing. */
export interface ExpenseFormValues {
  description: string
  amount: string
  paidBy: string
  date: string
  category: string
  splitType: SplitType
  equalMemberIds: string[]
  exactShares: Record<string, string>
  percentShares: Record<string, string>
}

export type FieldName = 'description' | 'amount' | 'paidBy' | 'date' | 'category' | 'split'

export interface FormErrors {
  description?: string
  amount?: string
  paidBy?: string
  date?: string
  category?: string
  /** Error for the split as a whole, e.g. "₹12.50 left to assign". */
  split?: string
  /** Errors for individual member inputs in exact / percent splits. */
  shares: Record<string, string>
}

export type ValidationResult =
  | { ok: true; expense: NewExpense }
  | { ok: false; errors: FormErrors }

export function emptyFormValues(members: Member[], today: string): ExpenseFormValues {
  return {
    description: '',
    amount: '',
    paidBy: '',
    date: today,
    category: '',
    splitType: 'equal',
    equalMemberIds: members.map((m) => m.id),
    exactShares: {},
    percentShares: {},
  }
}

export function validateDescription(value: string): string | undefined {
  const trimmed = value.trim()
  if (trimmed === '') return 'Description is required'
  if (trimmed.length > DESCRIPTION_MAX) return `Description must be ${DESCRIPTION_MAX} characters or fewer`
  return undefined
}

export function validateAmount(value: string): { paise?: number; error?: string } {
  const parsed = parseRupeesToPaise(value)
  if (!parsed.ok) {
    switch (parsed.reason) {
      case 'empty':
        return { error: 'Amount is required' }
      case 'negative':
        return { error: 'Amount must be more than ₹0' }
      case 'too_many_decimals':
        return { error: 'Amount can have at most 2 decimal places' }
      case 'invalid':
        return { error: 'Enter a valid amount, for example 1250.50' }
    }
  }
  if (parsed.value <= 0) return { error: 'Amount must be more than ₹0' }
  if (parsed.value > MAX_AMOUNT_PAISE) return { error: `Amount cannot be more than ${formatPaise(MAX_AMOUNT_PAISE)}` }
  return { paise: parsed.value }
}

export function validateDate(value: string, today: string): string | undefined {
  if (value.trim() === '') return 'Date is required'
  if (!isValidIsoDate(value)) return 'Enter a valid date'
  if (value > today) return 'Date cannot be in the future'
  return undefined
}

/** Message for the difference between what was assigned and what was needed. */
export function describeExactDifference(amount: number, assigned: number): string | undefined {
  const diff = amount - assigned
  if (diff > 0) return `${formatPaise(diff)} left to assign`
  if (diff < 0) return `${formatPaise(-diff)} over the amount`
  return undefined
}

export function describePercentDifference(assignedBp: number): string | undefined {
  const diff = 10000 - assignedBp
  if (diff > 0) return `${formatBasisPoints(diff)}% left to assign`
  if (diff < 0) return `${formatBasisPoints(-diff)}% over 100%`
  return undefined
}

/** Parses per-member inputs. Blank counts as 0. Returns parsed values plus per-member errors. */
function parseShareInputs(
  inputs: Record<string, string>,
  members: Member[],
  kind: 'exact' | 'percent',
): { values: Record<string, number>; errors: Record<string, string> } {
  const values: Record<string, number> = {}
  const errors: Record<string, string> = {}
  for (const { id } of members) {
    const raw = inputs[id] ?? ''
    if (raw.trim() === '') continue
    const parsed = parseHundredths(raw)
    if (!parsed.ok) {
      if (parsed.reason === 'negative') errors[id] = kind === 'exact' ? 'Must be ₹0 or more' : 'Must be between 0 and 100'
      else if (parsed.reason === 'too_many_decimals') errors[id] = 'At most 2 decimal places'
      else errors[id] = 'Enter a number'
      continue
    }
    if (kind === 'percent' && parsed.value > 10000) {
      errors[id] = 'Must be between 0 and 100'
      continue
    }
    values[id] = parsed.value
  }
  return { values, errors }
}

function validateSplit(
  values: ExpenseFormValues,
  members: Member[],
  amount: number | undefined,
): { split?: Split; error?: string; shares: Record<string, string> } {
  const memberIds = members.map((m) => m.id)

  if (values.splitType === 'equal') {
    const selected = memberIds.filter((id) => values.equalMemberIds.includes(id))
    if (selected.length === 0) return { error: 'Select at least one member', shares: {} }
    return { split: { type: 'equal', memberIds: selected }, shares: {} }
  }

  if (values.splitType === 'exact') {
    const { values: paise, errors } = parseShareInputs(values.exactShares, members, 'exact')
    if (Object.keys(errors).length > 0) return { error: 'Fix the amounts below', shares: errors }
    // Without a valid total we cannot say how much is left; the amount field already has an error.
    if (amount === undefined) return { shares: {} }
    const assigned = Object.values(paise).reduce((s, v) => s + v, 0)
    const difference = describeExactDifference(amount, assigned)
    if (difference) return { error: difference, shares: {} }
    const shares = Object.fromEntries(Object.entries(paise).filter(([, v]) => v > 0))
    return { split: { type: 'exact', shares }, shares: {} }
  }

  const { values: bp, errors } = parseShareInputs(values.percentShares, members, 'percent')
  if (Object.keys(errors).length > 0) return { error: 'Fix the percentages below', shares: errors }
  const assigned = Object.values(bp).reduce((s, v) => s + v, 0)
  const difference = describePercentDifference(assigned)
  if (difference) return { error: `Percentages must add up to 100% (${difference})`, shares: {} }
  const shares = Object.fromEntries(
    Object.entries(bp)
      .filter(([, v]) => v > 0)
      .map(([id, v]) => [id, v / 100]),
  )
  return { split: { type: 'percent', shares }, shares: {} }
}

/** Validates every field at once and either returns a ready-to-save expense or all errors. */
export function validateExpenseForm(values: ExpenseFormValues, members: Member[], today: string): ValidationResult {
  const errors: FormErrors = { shares: {} }

  errors.description = validateDescription(values.description)
  const amount = validateAmount(values.amount)
  errors.amount = amount.error
  if (values.paidBy === '') errors.paidBy = 'Choose who paid'
  else if (!members.some((m) => m.id === values.paidBy)) errors.paidBy = 'Choose a trip member'
  errors.date = validateDate(values.date, today)
  if (values.category === '') errors.category = 'Choose a category'
  else if (!isCategory(values.category)) errors.category = `Category must be one of ${CATEGORIES.join(', ')}`

  const split = validateSplit(values, members, amount.paise)
  errors.split = split.error
  errors.shares = split.shares

  const category = values.category
  if (
    errors.description || errors.amount || errors.paidBy || errors.date || errors.category || errors.split ||
    Object.keys(errors.shares).length > 0 || amount.paise === undefined || !split.split || !isCategory(category)
  ) {
    return { ok: false, errors }
  }

  return {
    ok: true,
    expense: {
      description: values.description.trim(),
      amount: amount.paise,
      paidBy: values.paidBy,
      date: values.date,
      category,
      split: split.split,
    },
  }
}

export function hasErrors(errors: FormErrors): boolean {
  const fields: FieldName[] = ['description', 'amount', 'paidBy', 'date', 'category', 'split']
  return fields.some((f) => errors[f] !== undefined) || Object.keys(errors.shares).length > 0
}
