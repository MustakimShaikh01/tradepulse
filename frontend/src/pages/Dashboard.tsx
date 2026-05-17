import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { AreaChart, Area, ResponsiveContainer } from 'recharts'
import AppLayout from '@/layouts/AppLayout'
import api from '@/services/api'
import { TrendingUp, TrendingDown, Activity, Zap, BarChart2, RefreshCw, Star, Plus } from 'lucide-react'

// Sector colour map
const SECTOR_COLORS: Record<string, string> = {
  IT:          '#6366f1',
  Banking:     '#3b82f6',
  Auto:        '#f59e0b',
  Energy:      '#10b981',
  Pharma:      '#a78bfa',
  Power:       '#06b6d4',
  Infra:       '#f97316',
  Finance:     '#ec4899',
  FMCG:        '#84cc16',
  Consumer:    '#fb923c',
  Fintech:     '#e879f9',
  Metals:      '#94a3b8',
  Travel:      '#34d399',
  Conglomerate:'#fbbf24',
}

type Quote = {
  symbol: string; price: number; change: number; change_pct: number;
  volume: number; high: number; low: number; open: number; sector: string; pe: number | null
}

function MiniSparkline({ symbol, up }: { symbol: string; up: boolean }) {
  const { data } = useQuery({
    queryKey: ['spark', symbol],
    queryFn:  () => api.get(`/market/candles/${symbol}?interval=1d&limit=14`).then(r => r.data),
    staleTime: 120_000,
  })
  const pts = (data?.candles ?? []).map((c: { close: number }) => ({ v: c.close }))
  if (pts.length < 2) return <div className="w-16 h-8 bg-white/5 rounded animate-pulse" />
  return (
    <ResponsiveContainer width={64} height={32}>
      <AreaChart data={pts}>
        <defs>
          <linearGradient id={`sg-${symbol}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={up ? '#22c55e' : '#ef4444'} stopOpacity={0.4} />
            <stop offset="100%" stopColor={up ? '#22c55e' : '#ef4444'} stopOpacity={0} />
          </linearGradient>
        </defs>
        <Area type="monotone" dataKey="v" stroke={up ? '#22c55e' : '#ef4444'}
          fill={`url(#sg-${symbol})`} strokeWidth={1.5} dot={false} />
      </AreaChart>
    </ResponsiveContainer>
  )
}

function SectorHeatmap({ quotes }: { quotes: Quote[] }) {
  const sectors: Record<string, { total: number; change: number; count: number }> = {}
  quotes.forEach(q => {
    if (!sectors[q.sector]) sectors[q.sector] = { total: 0, change: 0, count: 0 }
    sectors[q.sector].change += q.change_pct
    sectors[q.sector].count  += 1
  })
  Object.keys(sectors).forEach(k => { sectors[k].total = sectors[k].change / sectors[k].count })

  return (
    <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
      {Object.entries(sectors).sort((a,b) => b[1].total - a[1].total).map(([sector, data]) => {
        const avg = data.total
        const intensity = Math.min(Math.abs(avg) / 3, 1)
        const color = avg >= 0 ? `rgba(34,197,94,${0.15 + intensity * 0.45})` : `rgba(239,68,68,${0.15 + intensity * 0.45})`
        return (
          <div key={sector} style={{ background: color }}
            className="rounded-xl p-2.5 border border-white/10 text-center transition-all hover:scale-105 cursor-default">
            <div className="text-xs font-medium text-white truncate">{sector}</div>
            <div className={`text-sm font-bold mt-0.5 ${avg >= 0 ? 'text-success' : 'text-danger'}`}>
              {avg >= 0 ? '+' : ''}{avg.toFixed(2)}%
            </div>
            <div className="text-xs text-slate-500">{data.count} stocks</div>
          </div>
        )
      })}
    </div>
  )
}

function StockRow({ q }: { q: Quote }) {
  const up = q.change_pct >= 0
  return (
    <div className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-white/5 transition-all group">
      <div className="w-28 shrink-0">
        <div className="text-sm font-semibold text-white">{q.symbol}</div>
        <div className="text-xs text-slate-600">{q.sector}</div>
      </div>
      <MiniSparkline symbol={q.symbol} up={up} />
      <div className="flex-1 text-right">
        <div className="text-sm font-mono text-white">₹{q.price.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
        <div className={`text-xs font-mono ${up ? 'text-success' : 'text-danger'}`}>
          {up ? '+' : ''}{q.change_pct.toFixed(2)}%
        </div>
      </div>
      <div className="w-16 text-right hidden md:block">
        <div className="text-xs text-slate-500">{(q.volume / 1e6).toFixed(1)}M vol</div>
        <div className="text-xs text-slate-600">{q.pe ? `P/E ${q.pe}` : '—'}</div>
      </div>
      <div className={`w-2 h-8 rounded-full shrink-0 ${up ? 'bg-success/60' : 'bg-danger/60'} mr-2`} />
      <WatchlistDropdown symbol={q.symbol} />
    </div>
  )
}

function WatchlistDropdown({ symbol }: { symbol: string }) {
  const qc = useQueryClient()
  const [open, setOpen] = useState(false)
  const [newListName, setNewListName] = useState('')

  const { data: watchlists = [] } = useQuery({
    queryKey: ['watchlists'],
    queryFn: () => api.get('/watchlists/').then(r => r.data),
    staleTime: 60_000,
  })

  const createList = useMutation({
    mutationFn: (name: string) => api.post('/watchlists/', { name }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['watchlists'] })
      setNewListName('')
    }
  })

  const addToList = useMutation({
    mutationFn: (listId: string) => api.post(`/watchlists/${listId}/items`, { symbol }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['watchlists'] })
      setOpen(false)
    }
  })

  return (
    <div className="relative">
      <button onClick={() => setOpen(!open)} className="btn-ghost p-1.5 bg-white/5 rounded-lg hover:bg-white/10" title="Add to Watchlist">
        <Star size={14} className="text-slate-400 hover:text-brand-400" />
      </button>
      {open && (
        <>
        <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
        <div className="absolute right-0 bottom-full mb-2 w-56 bg-[#1a1a2e] border border-white/10 rounded-xl shadow-xl z-50 p-3">
          <div className="text-xs font-semibold text-white mb-2">Add {symbol} to Watchlist</div>
          {watchlists.length > 0 ? (
            <div className="space-y-1 mb-3 max-h-32 overflow-y-auto pr-1">
              {watchlists.map((wl: { id: string, name: string, items: { symbol: string }[] }) => {
                const added = wl.items?.some(i => i.symbol === symbol)
                return (
                  <button key={wl.id} onClick={() => !added && addToList.mutate(wl.id)} disabled={added}
                    className={`w-full text-left text-xs px-2 py-1.5 rounded-lg flex items-center justify-between transition-colors ${added ? 'text-slate-500 cursor-not-allowed' : 'text-slate-300 hover:bg-white/10'}`}>
                    <span className="truncate">{wl.name}</span>
                    {added && <span className="text-success text-[10px] shrink-0">Added</span>}
                  </button>
                )
              })}
            </div>
          ) : (
            <div className="text-xs text-slate-500 mb-3">No watchlists yet.</div>
          )}
          <div className="flex gap-2 border-t border-white/10 pt-3">
            <input 
              value={newListName} 
              onChange={e => setNewListName(e.target.value)} 
              placeholder="New list name..."
              className="flex-1 min-w-0 bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-xs text-white focus:outline-none focus:border-brand-500"
              onKeyDown={e => { if (e.key === 'Enter' && newListName) createList.mutate(newListName) }}
            />
            <button 
              onClick={() => { if(newListName) createList.mutate(newListName) }}
              disabled={!newListName || createList.isPending}
              className="bg-brand-600 text-white p-1 rounded-lg hover:bg-brand-500 transition-colors shrink-0 disabled:opacity-50"
            >
              <Plus size={14} />
            </button>
          </div>
        </div>
        </>
      )}
    </div>
  )
}

const INDEX_PILLS = [
  { label: 'NIFTY 50',   value: '22,401', change: '+0.34%', up: true  },
  { label: 'BANKNIFTY',  value: '48,210', change: '−0.51%', up: false },
  { label: 'SENSEX',     value: '73,854', change: '+0.29%', up: true  },
  { label: 'India VIX',  value: '12.80',  change: '−4.12%', up: false },
]

type MoverStock = { symbol: string; price: number; change: number; change_pct: number; volume: number; sector: string }

export default function Dashboard() {
  const [filter, setFilter] = useState<'all' | 'gainers' | 'losers'>('all')

  const { data: allQuotes = [], isLoading, refetch, isFetching } = useQuery<Quote[]>({
    queryKey: ['all-quotes'],
    queryFn:  () => api.get('/market/quotes').then(r => r.data),
    staleTime: 30_000,
    refetchInterval: 30_000,
  })

  const { data: movers } = useQuery({
    queryKey: ['movers'],
    queryFn:  () => api.get('/market/movers').then(r => r.data),
    staleTime: 30_000,
    refetchInterval: 30_000,
  })

  const displayed = filter === 'gainers'
    ? [...allQuotes].sort((a,b) => b.change_pct - a.change_pct)
    : filter === 'losers'
      ? [...allQuotes].sort((a,b) => a.change_pct - b.change_pct)
      : [...allQuotes].sort((a,b) => a.symbol.localeCompare(b.symbol))

  const bullishCount = allQuotes.filter(q => q.change_pct >= 0).length
  const bearishCount = allQuotes.length - bullishCount

  return (
    <AppLayout>
      <div className="p-6 space-y-6 max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Market Dashboard</h1>
            <p className="text-sm text-slate-500 mt-0.5">NSE real-time overview · auto-refreshes every 30s</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <span className="w-2 h-2 rounded-full bg-success inline-block" /> {bullishCount} bullish
              <span className="w-2 h-2 rounded-full bg-danger inline-block ml-2" /> {bearishCount} bearish
            </div>
            <button onClick={() => refetch()} className="btn-ghost p-1.5" title="Refresh">
              <RefreshCw size={14} className={isFetching ? 'animate-spin text-brand-400' : ''} />
            </button>
          </div>
        </div>

        {/* Index Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {INDEX_PILLS.map(p => (
            <div key={p.label} className="card py-3">
              <p className="text-xs text-slate-500">{p.label}</p>
              <p className="text-lg font-mono font-bold text-white mt-1">{p.value}</p>
              <span className={p.up ? 'badge-gain' : 'badge-loss'}>{p.change}</span>
            </div>
          ))}
        </div>

        {/* Sector Heatmap */}
        <section>
          <div className="flex items-center gap-2 mb-3">
            <BarChart2 size={15} className="text-brand-400" />
            <h2 className="text-sm font-semibold text-white">Sector Heatmap</h2>
          </div>
          {allQuotes.length > 0
            ? <SectorHeatmap quotes={allQuotes} />
            : <div className="grid grid-cols-7 gap-2">{Array(7).fill(0).map((_,i) => <div key={i} className="h-16 rounded-xl bg-white/5 animate-pulse" />)}</div>
          }
        </section>

        {/* Top Gainers / Losers */}
        <div className="grid md:grid-cols-2 gap-4">
          <div className="card">
            <div className="flex items-center gap-2 mb-3">
              <TrendingUp size={14} className="text-success" />
              <h2 className="text-sm font-semibold text-white">Top Gainers</h2>
            </div>
            <div className="space-y-1">
              {movers?.gainers?.slice(0,5).map((s: MoverStock) => (
                <div key={s.symbol} className="flex items-center justify-between px-2 py-1.5 rounded-lg hover:bg-white/5">
                  <div>
                    <span className="text-sm font-semibold text-white">{s.symbol}</span>
                    <span className="text-xs text-slate-600 ml-2">{s.sector}</span>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-mono text-white">₹{s.price.toLocaleString('en-IN')}</div>
                    <div className="text-xs font-mono text-success">+{s.change_pct.toFixed(2)}%</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="card">
            <div className="flex items-center gap-2 mb-3">
              <TrendingDown size={14} className="text-danger" />
              <h2 className="text-sm font-semibold text-white">Top Losers</h2>
            </div>
            <div className="space-y-1">
              {movers?.losers?.slice(0,5).map((s: MoverStock) => (
                <div key={s.symbol} className="flex items-center justify-between px-2 py-1.5 rounded-lg hover:bg-white/5">
                  <div>
                    <span className="text-sm font-semibold text-white">{s.symbol}</span>
                    <span className="text-xs text-slate-600 ml-2">{s.sector}</span>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-mono text-white">₹{s.price.toLocaleString('en-IN')}</div>
                    <div className="text-xs font-mono text-danger">{s.change_pct.toFixed(2)}%</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* All Stocks Live Table */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Activity size={15} className={isFetching ? 'text-brand-400 animate-pulse' : 'text-brand-400'} />
              <h2 className="text-sm font-semibold text-white">All Stocks</h2>
              <span className="text-xs text-slate-600">({allQuotes.length} stocks)</span>
            </div>
            <div className="flex gap-1">
              {(['all','gainers','losers'] as const).map(f => (
                <button key={f} onClick={() => setFilter(f)}
                  className={`text-xs px-3 py-1 rounded-lg transition-all capitalize ${filter === f ? 'bg-brand-600 text-white' : 'text-slate-500 hover:text-white'}`}>
                  {f === 'gainers' ? <><TrendingUp size={10} className="inline mr-1" />Gainers</> :
                   f === 'losers'  ? <><TrendingDown size={10} className="inline mr-1" />Losers</> :
                   <><Zap size={10} className="inline mr-1" />All</>}
                </button>
              ))}
            </div>
          </div>
          <div className="card p-2">
            {isLoading
              ? Array(8).fill(0).map((_,i) => <div key={i} className="h-12 bg-white/5 rounded-xl mb-1 animate-pulse" />)
              : displayed.map(q => <StockRow key={q.symbol} q={q} />)
            }
          </div>
        </section>
      </div>
    </AppLayout>
  )
}
