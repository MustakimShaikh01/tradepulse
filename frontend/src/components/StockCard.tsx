import { TrendingUp, TrendingDown } from 'lucide-react'
import clsx from 'clsx'

interface Props {
  symbol:     string
  price:      number
  change:     number
  change_pct: number
  volume?:    number
  onClick?:   () => void
}

export default function StockCard({ symbol, price, change, change_pct, volume, onClick }: Props) {
  const isGain = change_pct >= 0

  return (
    <div
      onClick={onClick}
      className={clsx(
        'card cursor-pointer select-none',
        'hover:shadow-lg hover:shadow-brand-500/5 transition-all duration-200',
      )}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-semibold text-white tracking-wide">{symbol}</p>
          {volume != null && (
            <p className="text-xs text-slate-500 mt-0.5">Vol {(volume / 1_000_000).toFixed(1)}M</p>
          )}
        </div>
        <span className={isGain ? 'badge-gain' : 'badge-loss'}>
          {isGain ? '+' : ''}{change_pct.toFixed(2)}%
        </span>
      </div>

      <div className="mt-3 flex items-end justify-between">
        <p className="text-xl font-mono font-bold text-white">
          ₹{price.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
        </p>
        <span className={clsx('flex items-center gap-1 text-sm font-mono', isGain ? 'text-success' : 'text-danger')}>
          {isGain ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
          {isGain ? '+' : ''}{change.toFixed(2)}
        </span>
      </div>
    </div>
  )
}
