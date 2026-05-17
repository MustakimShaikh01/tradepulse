import { useQuery } from '@tanstack/react-query'
import AppLayout from '@/layouts/AppLayout'
import PnLBadge from '@/components/PnLBadge'
import api from '@/services/api'
import { Briefcase, ArrowUpRight, ArrowDownRight } from 'lucide-react'

export default function Portfolio() {
  const { data, isLoading } = useQuery({
    queryKey: ['portfolio'],
    queryFn:  () => api.get('/portfolio/').then(r => r.data),
    refetchInterval: 15_000,
  })

  const holdings      = data?.holdings ?? []
  const totalInvested = data?.total_invested ?? 0
  const currentValue  = data?.current_value ?? 0
  const totalPnl      = data?.total_pnl ?? 0
  const totalPnlPct   = data?.total_pnl_pct ?? 0

  return (
    <AppLayout>
      <div className="p-6 space-y-8 max-w-5xl mx-auto">
        <div>
          <h1 className="text-2xl font-bold text-white">Portfolio</h1>
          <p className="text-sm text-slate-500 mt-1">Real-time P&L across all holdings</p>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Invested',      value: `₹${totalInvested.toLocaleString('en-IN')}`,   sub: '' },
            { label: 'Current Value', value: `₹${currentValue.toLocaleString('en-IN')}`,    sub: '' },
            { label: 'Total P&L',     value: null, pnl: totalPnl,    pct: totalPnlPct },
            { label: 'Holdings',      value: `${holdings.length}`,                          sub: 'positions' },
          ].map(s => (
            <div key={s.label} className="card">
              <p className="text-xs text-slate-500">{s.label}</p>
              {s.pnl !== undefined
                ? <div className="mt-1"><PnLBadge value={s.pnl} showPct pct={s.pct} size="lg" /></div>
                : <p className="text-xl font-mono font-bold text-white mt-1">{s.value}</p>
              }
            </div>
          ))}
        </div>

        {/* Holdings table */}
        <div className="card overflow-hidden p-0">
          <div className="px-4 py-3 border-b border-white/10 flex items-center gap-2">
            <Briefcase size={14} className="text-brand-400" />
            <h2 className="text-sm font-semibold text-white">Holdings</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-slate-500 border-b border-white/5">
                  {['Symbol', 'Qty', 'Avg Price', 'LTP', 'Invested', 'Current', 'P&L'].map(h => (
                    <th key={h} className="text-left px-4 py-3 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading && (
                  <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-500">Loading…</td></tr>
                )}
                {holdings.length === 0 && !isLoading && (
                  <tr><td colSpan={7} className="px-4 py-12 text-center text-slate-500">
                    No holdings yet. Add a transaction to get started.
                  </td></tr>
                )}
                {holdings.map((h: { symbol: string; quantity: number; avg_price: number; current_price: number; invested: number; current_value: number; pnl: number; pnl_pct: number }) => (
                  <tr key={h.symbol} className="border-b border-white/5 hover:bg-white/3 transition-colors">
                    <td className="px-4 py-3 font-semibold text-white">{h.symbol}</td>
                    <td className="px-4 py-3 font-mono text-slate-300">{h.quantity}</td>
                    <td className="px-4 py-3 font-mono text-slate-300">₹{h.avg_price.toFixed(2)}</td>
                    <td className="px-4 py-3 font-mono text-white font-medium">₹{h.current_price.toFixed(2)}</td>
                    <td className="px-4 py-3 font-mono text-slate-400">₹{h.invested.toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3 font-mono text-slate-300">₹{h.current_value.toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3">
                      <PnLBadge value={h.pnl} showPct pct={h.pnl_pct} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppLayout>
  )
}
