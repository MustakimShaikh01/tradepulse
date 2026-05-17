import clsx from 'clsx'

interface Props {
  value: number
  prefix?: string
  showPct?: boolean
  pct?: number
  size?: 'sm' | 'md' | 'lg'
}

export default function PnLBadge({ value, prefix = '₹', showPct = false, pct, size = 'md' }: Props) {
  const isGain = value >= 0
  const sizeClass = { sm: 'text-xs', md: 'text-sm', lg: 'text-base' }[size]

  return (
    <span className={clsx(
      'inline-flex items-center gap-1 font-mono font-medium rounded-md px-2 py-0.5',
      sizeClass,
      isGain ? 'text-success bg-green-500/10' : 'text-danger bg-red-500/10'
    )}>
      {isGain ? '+' : ''}
      {prefix}{Math.abs(value).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
      {showPct && pct != null && (
        <span className="opacity-70">({isGain ? '+' : ''}{pct.toFixed(2)}%)</span>
      )}
    </span>
  )
}
