import { parseHundredths } from '../lib/money'
import { describeExactDifference, describePercentDifference, type ExpenseFormValues } from '../lib/validation'
import type { Member, SplitType } from '../types'

interface SplitEditorProps {
  members: Member[]
  values: ExpenseFormValues
  /** Parsed amount in paise, or undefined while the amount field is invalid. */
  amountPaise: number | undefined
  error?: string
  shareErrors: Record<string, string>
  onChange: (patch: Partial<ExpenseFormValues>) => void
}

const SPLIT_OPTIONS: { value: SplitType; label: string }[] = [
  { value: 'equal', label: 'Equally' },
  { value: 'exact', label: 'Exact amounts' },
  { value: 'percent', label: 'Percentages' },
]

/** Sums the inputs that currently parse; used only for the live "left to assign" hint. */
function sumValid(inputs: Record<string, string>): number {
  return Object.values(inputs).reduce((sum, raw) => {
    const parsed = parseHundredths(raw)
    return parsed.ok ? sum + parsed.value : sum
  }, 0)
}

export function SplitEditor({ members, values, amountPaise, error, shareErrors, onChange }: SplitEditorProps) {
  const toggleMember = (id: string, checked: boolean) => {
    const next = checked ? [...values.equalMemberIds, id] : values.equalMemberIds.filter((m) => m !== id)
    onChange({ equalMemberIds: next })
  }

  let live: string | undefined
  if (values.splitType === 'exact' && amountPaise !== undefined) {
    live = describeExactDifference(amountPaise, sumValid(values.exactShares)) ?? 'All of the amount is assigned'
  } else if (values.splitType === 'percent') {
    live = describePercentDifference(sumValid(values.percentShares)) ?? 'Percentages add up to 100%'
  }

  return (
    <fieldset className={error ? 'split field--invalid' : 'split'} aria-describedby={error ? 'split-error' : undefined}>
      <legend className="field__label">Split</legend>

      <div className="segmented" role="radiogroup" aria-label="Split type">
        {SPLIT_OPTIONS.map((option) => (
          <label key={option.value} className="segmented__option">
            <input
              type="radio"
              name="splitType"
              value={option.value}
              checked={values.splitType === option.value}
              onChange={() => onChange({ splitType: option.value })}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>

      {values.splitType === 'equal' && (
        <div className="split__members">
          <p className="field__hint">Who shares this expense? The payer does not have to be included.</p>
          {members.map((member) => (
            <label key={member.id} className="checkbox">
              <input
                id={`equal-${member.id}`}
                type="checkbox"
                checked={values.equalMemberIds.includes(member.id)}
                onChange={(e) => toggleMember(member.id, e.target.checked)}
              />
              <span>{member.name}</span>
            </label>
          ))}
        </div>
      )}

      {values.splitType !== 'equal' && (
        <div className="split__members">
          <p className="field__hint">
            {values.splitType === 'exact'
              ? 'Enter each person’s share in ₹. Leave blank for ₹0.'
              : 'Enter each person’s share in %. Leave blank for 0%.'}
          </p>
          {members.map((member) => {
            const key = values.splitType === 'exact' ? 'exactShares' : 'percentShares'
            const inputs = values[key]
            const inputId = `share-${member.id}`
            const memberError = shareErrors[member.id]
            return (
              <div key={member.id} className={memberError ? 'share-row field--invalid' : 'share-row'}>
                <label htmlFor={inputId}>
                  {member.name} {values.splitType === 'exact' ? '(₹)' : '(%)'}
                </label>
                <input
                  id={inputId}
                  className="input"
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  value={inputs[member.id] ?? ''}
                  aria-invalid={memberError ? true : undefined}
                  aria-describedby={memberError ? `${inputId}-error` : undefined}
                  onChange={(e) => {
                    const next = { ...inputs, [member.id]: e.target.value }
                    onChange(key === 'exactShares' ? { exactShares: next } : { percentShares: next })
                  }}
                />
                {memberError && (
                  <p id={`${inputId}-error`} className="field__error">
                    {memberError}
                  </p>
                )}
              </div>
            )
          })}
          {live && (
            <p className="split__live" aria-live="polite">
              {live}
            </p>
          )}
        </div>
      )}

      {error && (
        <p id="split-error" className="field__error">
          {error}
        </p>
      )}
    </fieldset>
  )
}
