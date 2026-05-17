import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { AreaChart, Area, BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts'
import AppLayout from '@/layouts/AppLayout'
import api from '@/services/api'
import { Star, Plus, Trash2, Search, TrendingUp, TrendingDown, RefreshCw, BarChart2, Activity } from 'lucide-react'

const TIMEFRAMES = [
  { label: '1W', interval: '1d', limit: 7 },
  { label: '1M', interval: '1d', limit: 30 },
  { label: '3M', interval: '1d', limit: 90 },
  { label: '6M', interval: '1d', limit: 180 },
  { label: '1Y', interval: '1d', limit: 365 },
]

const CHART_TYPES = ['Area', 'Line', 'Volume', 'BB']

function RSIGauge({ value }: { value: number }) {
  const color = value > 70 ? '#ef4444' : value < 30 ? '#22c55e' : '#6366f1'
  const label = value > 70 ? 'Overbought' : value < 30 ? 'Oversold' : 'Neutral'
  return (
    <div className="text-center">
      <div className="text-2xl font-bold" style={{ color }}>{value}</div>
      <div className="text-xs text-slate-500">RSI · {label}</div>
    </div>
  )
}

function StatCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="bg-white/5 rounded-xl p-3 border border-white/10">
      <div className="text-xs text-slate-500 mb-1">{label}</div>
      <div className="text-sm font-semibold text-white">{value}</div>
      {sub && <div className="text-xs text-slate-600 mt-0.5">{sub}</div>}
    </div>
  )
}

function StockAnalysis({ symbol, onClose }: { symbol: string; onClose: () => void }) {
  const [tf, setTf]       = useState(TIMEFRAMES[1])
  const [chart, setChart] = useState('Area')

  const { data, isLoading, refetch, dataUpdatedAt } = useQuery({
    queryKey: ['candles', symbol, tf.interval, tf.limit],
    queryFn:  () => api.get(`/market/candles/${symbol}?interval=${tf.interval}&limit=${tf.limit}`).then(r => r.data),
    staleTime: 60_000,
  })

  const { data: quote } = useQuery({
    queryKey: ['quote', symbol],
    queryFn:  () => api.get(`/market/quote/${symbol}`).then(r => r.data),
    staleTime: 30_000,
    refetchInterval: 30_000,
  })

  const chartData = useMemo(() =>
    (data?.candles ?? []).map((c: { time: number; open: number; high: number; low: number; close: number; volume: number }) => ({
      date: new Date(c.time * 1000).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }),
      close: c.close, open: c.open, high: c.high, low: c.low, volume: c.volume,
    })), [data])

  const ind  = data?.indicators ?? {}
  const isUp = (quote?.change_pct ?? 0) >= 0
  const freshTime = dataUpdatedAt ? new Date(dataUpdatedAt).toLocaleTimeString() : '—'

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold text-white">{symbol}</h2>
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${isUp ? 'bg-success/20 text-success' : 'bg-danger/20 text-danger'}`}>
              {isUp ? '+' : ''}{quote?.change_pct?.toFixed(2) ?? '—'}%
            </span>
          </div>
          <div className="text-2xl font-mono font-bold text-white mt-1">
            ₹{quote?.price?.toLocaleString('en-IN', { minimumFractionDigits: 2 }) ?? '—'}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">{data?.meta?.sector} · {data?.meta?.exchange} · Updated {freshTime}</div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => refetch()} className="btn-ghost p-1.5" title="Refresh"><RefreshCw size={14} /></button>
          <button onClick={onClose} className="btn-ghost p-1.5 text-slate-400 hover:text-white">✕</button>
        </div>
      </div>

      {/* Timeframe + Chart type */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex gap-1">
          {TIMEFRAMES.map(t => (
            <button key={t.label} onClick={() => setTf(t)}
              className={`text-xs px-2.5 py-1 rounded-lg transition-all ${tf.label === t.label ? 'bg-brand-600 text-white' : 'text-slate-500 hover:text-white'}`}>
              {t.label}
            </button>
          ))}
        </div>
        <div className="flex gap-1">
          {CHART_TYPES.map(c => (
            <button key={c} onClick={() => setChart(c)}
              className={`text-xs px-2.5 py-1 rounded-lg transition-all flex items-center gap-1 ${chart === c ? 'bg-white/10 text-white' : 'text-slate-600 hover:text-slate-300'}`}>
              {c === 'Volume' ? <BarChart2 size={11} /> : <Activity size={11} />} {c}
            </button>
          ))}
        </div>
      </div>

      {/* Main Chart */}
      <div className="h-52 mb-4">
        {isLoading ? (
          <div className="h-full flex items-center justify-center text-slate-600 text-sm animate-pulse">Loading chart…</div>
        ) : chartData.length === 0 ? (
          <div className="h-full flex items-center justify-center text-slate-600 text-sm">No data</div>
        ) : chart === 'Volume' ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#64748b' }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
              <YAxis tick={{ fontSize: 10, fill: '#64748b' }} tickLine={false} axisLine={false} tickFormatter={v => `${(v/1e6).toFixed(1)}M`} />
              <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 8 }} labelStyle={{ color: '#94a3b8', fontSize: 11 }} />
              <Bar dataKey="volume" fill="#6366f1" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : chart === 'Line' ? (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#64748b' }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
              <YAxis tick={{ fontSize: 10, fill: '#64748b' }} tickLine={false} axisLine={false} domain={['auto', 'auto']} />
              <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 8 }} labelStyle={{ color: '#94a3b8', fontSize: 11 }} formatter={(v: number) => [`₹${v.toFixed(2)}`, 'Price']} />
              {ind.ma20 && <ReferenceLine y={ind.ma20} stroke="#f59e0b" strokeDasharray="4 2" label={{ value: 'MA20', fill: '#f59e0b', fontSize: 9 }} />}
              {ind.ma50 && <ReferenceLine y={ind.ma50} stroke="#a78bfa" strokeDasharray="4 2" label={{ value: 'MA50', fill: '#a78bfa', fontSize: 9 }} />}
              <Line type="monotone" dataKey="close" stroke={isUp ? '#22c55e' : '#ef4444'} dot={false} strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="priceGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={isUp ? '#22c55e' : '#ef4444'} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={isUp ? '#22c55e' : '#ef4444'} stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#64748b' }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
              <YAxis tick={{ fontSize: 10, fill: '#64748b' }} tickLine={false} axisLine={false} domain={['auto', 'auto']} />
              <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 8 }} labelStyle={{ color: '#94a3b8', fontSize: 11 }} formatter={(v: number) => [`₹${v.toFixed(2)}`, 'Close']} />
              {ind.ma20 && <ReferenceLine y={ind.ma20} stroke="#f59e0b" strokeDasharray="4 2" label={{ value: 'MA20', fill: '#f59e0b', fontSize: 9 }} />}
              {ind.ma50 && <ReferenceLine y={ind.ma50} stroke="#a78bfa" strokeDasharray="4 2" label={{ value: 'MA50', fill: '#a78bfa', fontSize: 9 }} />}
              <Area type="monotone" dataKey="close" stroke={isUp ? '#22c55e' : '#ef4444'} fill="url(#priceGrad)" strokeWidth={2} dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-4 gap-2 mb-4">
        <StatCard label="Open"       value={`₹${quote?.open?.toFixed(2) ?? '—'}`} />
        <StatCard label="High"       value={`₹${quote?.high?.toFixed(2) ?? '—'}`} />
        <StatCard label="Low"        value={`₹${quote?.low?.toFixed(2) ?? '—'}`} />
        <StatCard label="Prev Close" value={`₹${quote?.prev_close?.toFixed(2) ?? '—'}`} />
        <StatCard label="Volume"     value={quote?.volume ? `${(quote.volume / 1e6).toFixed(2)}M` : '—'} />
        <StatCard label="Mkt Cap"    value={data?.meta?.market_cap ? `₹${(data.meta.market_cap / 1000).toFixed(0)}B` : '—'} />
        <StatCard label="P/E Ratio"  value={data?.meta?.pe ? `${data.meta.pe}x` : 'N/A'} />
        <StatCard label="52W Range"  value={ind.week52_low && ind.week52_high ? `${ind.week52_low}–${ind.week52_high}` : '—'} sub="Low – High" />
      </div>

      {/* Technical Indicators */}
      <div className="grid grid-cols-4 gap-2">
        {ind.rsi != null && <div className="col-span-1 bg-white/5 rounded-xl p-3 border border-white/10 flex items-center justify-center"><RSIGauge value={ind.rsi} /></div>}
        <StatCard label="MA 20"   value={ind.ma20 ? `₹${ind.ma20}` : '—'} sub="Moving Average" />
        <StatCard label="MA 50"   value={ind.ma50 ? `₹${ind.ma50}` : '—'} sub="Moving Average" />
        <StatCard label="MACD"    value={ind.macd != null ? `${ind.macd > 0 ? '+' : ''}${ind.macd}` : '—'} sub={ind.macd != null ? (ind.macd > 0 ? 'Bullish crossover' : 'Bearish crossover') : ''} />
      </div>
      {(ind.bb_upper || ind.bb_lower) && (
        <div className="grid grid-cols-3 gap-2 mt-2">
          <StatCard label="BB Upper" value={ind.bb_upper ? `₹${ind.bb_upper}` : '—'} sub="Resistance zone" />
          <StatCard label="BB Middle" value={ind.bb_middle ? `₹${ind.bb_middle}` : '—'} sub="20-period MA" />
          <StatCard label="BB Lower" value={ind.bb_lower ? `₹${ind.bb_lower}` : '—'} sub="Support zone" />
        </div>
      )}
    </div>
  )
}

export default function Watchlist() {
  const qc = useQueryClient()
  const [newListName,  setNewListName]  = useState('')
  const [addSymbol,    setAddSymbol]    = useState('')
  const [activeListId, setActiveListId] = useState<string | null>(null)
  const [search,       setSearch]       = useState('')
  const [selectedSym,  setSelectedSym]  = useState<string | null>(null)

  const { data: lists = [] } = useQuery({
    queryKey: ['watchlists'],
    queryFn:  () => api.get('/watchlists/').then(r => r.data),
    staleTime: 30_000,
  })

  const createList = useMutation({
    mutationFn: () => api.post('/watchlists/', { name: newListName }),
    onSuccess:  (res) => { qc.invalidateQueries({ queryKey: ['watchlists'] }); setActiveListId(res.data.id); setNewListName('') },
  })

  const addItem = useMutation({
    mutationFn: (listId: string) => api.post(`/watchlists/${listId}/items`, { symbol: addSymbol.toUpperCase() }),
    onSuccess:  () => { qc.invalidateQueries({ queryKey: ['watchlists'] }); setAddSymbol('') },
  })

  const removeItem = useMutation({
    mutationFn: ({ listId, symbol }: { listId: string; symbol: string }) =>
      api.delete(`/watchlists/${listId}/items/${symbol}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['watchlists'] }),
  })

  const deleteList = useMutation({
    mutationFn: (id: string) => api.delete(`/watchlists/${id}`),
    onSuccess:  () => { qc.invalidateQueries({ queryKey: ['watchlists'] }); setActiveListId(null); setSelectedSym(null) },
  })

  const activeList  = lists.find((l: { id: string }) => l.id === activeListId)
  const allItems: { symbol: string }[] = activeList?.items ?? []
  const filtered    = allItems.filter(i => i.symbol.includes(search.toUpperCase()))

  return (
    <AppLayout>
      <div className="p-6 max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-white">Watchlists</h1>
          <p className="text-sm text-slate-500 mt-1">Track and analyse your stocks</p>
        </div>

        <div className="flex gap-4 h-[calc(100vh-180px)]">

          {/* Left: List manager */}
          <div className="w-52 shrink-0 space-y-3">
            <div className="flex gap-2">
              <input value={newListName} onChange={e => setNewListName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && newListName && createList.mutate()}
                placeholder="New list…"
                className="flex-1 min-w-0 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-brand-500" />
              <button onClick={() => newListName && createList.mutate()} className="btn-primary px-2.5"><Plus size={13} /></button>
            </div>
            {lists.map((wl: { id: string; name: string; items?: unknown[] }) => (
              <div key={wl.id} onClick={() => { setActiveListId(wl.id); setSelectedSym(null) }}
                className={`card cursor-pointer flex items-center justify-between group py-2.5 px-3 ${activeListId === wl.id ? 'border-brand-500/60 bg-brand-500/10' : ''}`}>
                <div className="flex items-center gap-1.5 min-w-0">
                  <Star size={11} className={activeListId === wl.id ? 'text-brand-400' : 'text-slate-600'} />
                  <span className="text-xs text-white truncate">{wl.name}</span>
                  <span className="text-xs text-slate-600">({(wl.items as unknown[] | undefined)?.length ?? 0})</span>
                </div>
                <button onClick={e => { e.stopPropagation(); deleteList.mutate(wl.id) }}
                  className="opacity-0 group-hover:opacity-100 text-slate-600 hover:text-danger ml-1 shrink-0">
                  <Trash2 size={11} />
                </button>
              </div>
            ))}
          </div>

          {/* Middle: Stock list */}
          <div className="w-64 shrink-0 flex flex-col gap-3">
            {activeList ? (
              <>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600" />
                    <input value={search} onChange={e => setSearch(e.target.value)}
                      placeholder="Search…"
                      className="w-full bg-white/5 border border-white/10 rounded-xl pl-8 pr-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-brand-500" />
                  </div>
                </div>
                <div className="flex gap-2">
                  <input value={addSymbol} onChange={e => setAddSymbol(e.target.value.toUpperCase())}
                    onKeyDown={e => e.key === 'Enter' && addSymbol && addItem.mutate(activeList.id)}
                    placeholder="Add symbol…"
                    className="flex-1 min-w-0 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-brand-500" />
                  <button onClick={() => addSymbol && addItem.mutate(activeList.id)} className="btn-primary px-2.5"><Plus size={13} /></button>
                </div>
                <div className="flex-1 overflow-y-auto space-y-1 pr-1">
                  {filtered.length === 0 && (
                    <div className="text-center py-8 text-xs text-slate-600">
                      {allItems.length === 0 ? 'Add symbols using the field above' : 'No matches'}
                    </div>
                  )}
                  {filtered.map(item => (
                    <StockRow key={item.symbol} symbol={item.symbol}
                      selected={selectedSym === item.symbol}
                      onClick={() => setSelectedSym(selectedSym === item.symbol ? null : item.symbol)}
                      onRemove={() => removeItem.mutate({ listId: activeList.id, symbol: item.symbol })} />
                  ))}
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center">
                <p className="text-xs text-slate-600">Select or create a watchlist</p>
              </div>
            )}
          </div>

          {/* Right: Analysis panel */}
          <div className="flex-1 card overflow-y-auto">
            {selectedSym ? (
              <StockAnalysis symbol={selectedSym} onClose={() => setSelectedSym(null)} />
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-600">
                <BarChart2 size={40} className="mb-3 opacity-40" />
                <p className="text-sm">Click any stock to see full analysis</p>
              </div>
            )}
          </div>

        </div>
      </div>
    </AppLayout>
  )
}

function StockRow({ symbol, selected, onClick, onRemove }: {
  symbol: string; selected: boolean; onClick: () => void; onRemove: () => void
}) {
  const { data } = useQuery({
    queryKey: ['quote', symbol],
    queryFn:  () => api.get(`/market/quote/${symbol}`).then(r => r.data),
    staleTime: 30_000,
    refetchInterval: 30_000,
  })
  const up = (data?.change_pct ?? 0) >= 0
  return (
    <div onClick={onClick}
      className={`flex items-center justify-between px-3 py-2.5 rounded-xl cursor-pointer group transition-all border ${
        selected ? 'border-brand-500/50 bg-brand-500/10' : 'border-transparent hover:bg-white/5 hover:border-white/10'
      }`}>
      <div className="flex items-center gap-2 min-w-0">
        {up ? <TrendingUp size={11} className="text-success shrink-0" /> : <TrendingDown size={11} className="text-danger shrink-0" />}
        <span className="text-sm font-medium text-white truncate">{symbol}</span>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <div className="text-right">
          <div className="text-xs font-mono text-white">{data?.price ? `₹${data.price.toLocaleString('en-IN')}` : '—'}</div>
          <div className={`text-xs font-mono ${up ? 'text-success' : 'text-danger'}`}>
            {data?.change_pct != null ? `${up ? '+' : ''}${data.change_pct.toFixed(2)}%` : '—'}
          </div>
        </div>
        <button onClick={e => { e.stopPropagation(); onRemove() }}
          className="opacity-0 group-hover:opacity-100 text-slate-600 hover:text-danger transition-all">
          <Trash2 size={11} />
        </button>
      </div>
    </div>
  )
}
