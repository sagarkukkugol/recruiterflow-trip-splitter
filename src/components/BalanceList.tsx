import { balanceStatus, type MemberBalance } from '../lib/balances'
import { formatPaise } from '../lib/money'

function statusText(balance: number): { text: string; tone: 'positive' | 'negative' | 'neutral' } {
  const status = balanceStatus(balance)
  switch (status.kind) {
    case 'gets_back':
      return { text: `gets back ${formatPaise(status.amount)}`, tone: 'positive' }
    case 'owes':
      return { text: `owes ${formatPaise(status.amount)}`, tone: 'negative' }
    case 'settled':
      return { text: 'settled up', tone: 'neutral' }
  }
}

export function BalanceList({ balances }: { balances: MemberBalance[] }) {
  return (
    <ul className="balances" aria-label="Balances">
      {balances.map(({ member, balance }) => {
        const { text, tone } = statusText(balance)
        return (
          <li key={member.id} className={`balance-card balance-card--${tone}`}>
            <span className="balance-card__name">{member.name}</span>
            <span className="balance-card__status">{text}</span>
          </li>
        )
      })}
    </ul>
  )
}
