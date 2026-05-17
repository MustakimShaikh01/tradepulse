import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import AppLayout from '@/layouts/AppLayout'
import api from '@/services/api'
import { Bell, Plus, Trash2, Pause, Play } from 'lucide-react'

const CONDITIONS = [
  { value: 'price_above',  label: 'Price Above ₹' },
  { value: 'price_below',  label: 'Price Below ₹' },
  { value: 'rsi_below',   label: 'RSI Below'      },
  { value: 'rsi_above',   label: 'RSI Above'      },
  { value: 'volume_spike',label: 'Volume Spike ×' },
]

const STATUS_COLOR: Record<string, string> = {
  active:    'badge-gain',
  triggered: 'badge-loss',
  paused:    'badge-neutral',
}

export default function Alerts() {
  const qc = useQueryClient()

  const [symbol,    setSymbol]    = useState('')
  const [condition, setCondition] = useState('price_above')
  const [threshold, setThreshold] = useState('')
  const [channels,  setChannels]  = useState<string[]>(['in_app'])

  // All market stocks — always populated regardless of watchlist
  const { data: marketQuotes = [] } = useQuery({
    queryKey: ['market-quotes'],
    queryFn:  () => api.get('/market/quotes').then(r => r.data),
    staleTime: 120_000,
  })

  // Watchlist symbols — used to mark favourites with ★
  const { data: watchlistData = [] } = useQuery({
    queryKey: ['watchlist-symbols'],
    queryFn:  () => api.get('/watchlists/').then(r => r.data),
    staleTime: 60_000,
  })

  const watchlistSymbols = new Set(
    watchlistData.flatMap((wl: { items?: { symbol: string }[] }) =>
      (wl.items ?? []).map((i: { symbol: string }) => i.symbol)
    )
  )

  const symbols: string[] = marketQuotes
    .map((q: { symbol: string }) => q.symbol)
    .sort()

  const { data: alerts = [], isLoading } = useQuery({
    queryKey: ['alerts'],
    queryFn:  () => api.get('/alerts/').then(r => r.data),
  })

  const create = useMutation({
    mutationFn: () => api.post('/alerts/', {
      symbol,
      condition,
      params: { threshold: parseFloat(threshold), value: parseFloat(threshold), multiplier: parseFloat(threshold) },
      channels,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['alerts'] })
      setSymbol('')
      setThreshold('')
    },
  })

  const patch = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.patch(`/alerts/${id}`, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['alerts'] }),
  })

  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/alerts/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['alerts'] }),
  })

  const toggleChannel = (ch: string) =>
    setChannels(prev => prev.includes(ch) ? prev.filter(c => c !== ch) : [...prev, ch])

  return (
    <AppLayout>
      <div className="p-6 space-y-8 max-w-4xl mx-auto">
        <div>
          <h1 className="text-2xl font-bold text-white">Smart Alerts</h1>
          <p className="text-sm text-slate-500 mt-1">Get notified the moment market conditions are met</p>
        </div>

        {/* Create Alert */}
        <div className="card border border-white/10">
          <h2 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
            <Plus size={14} className="text-brand-400" /> New Alert
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">

            {/* Symbol — locked to watchlist stocks only */}
            <select
              value={symbol}
              onChange={e => setSymbol(e.target.value)}
              className="col-span-2 sm:col-span-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-500"
            >
              <option value="" className="bg-[#1a1a2e] text-slate-500">Select stock…</option>
              {symbols.map(s => (
                <option key={s} value={s} className="bg-[#1a1a2e]">
                  {watchlistSymbols.has(s) ? '★ ' : ''}{s}
                </option>
              ))}
            </select>

            <select
              value={condition}
              onChange={e => setCondition(e.target.value)}
              className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-500"
            >
              {CONDITIONS.map(c => (
                <option key={c.value} value={c.value} className="bg-[#1a1a2e]">{c.label}</option>
              ))}
            </select>

            <input
              value={threshold}
              onChange={e => setThreshold(e.target.value)}
              placeholder="Value"
              type="number"
              className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-brand-500"
            />

            <button
              onClick={() => create.mutate()}
              disabled={!symbol || !threshold || create.isPending}
              className="btn-primary disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {create.isPending ? 'Creating…' : 'Create'}
            </button>
          </div>

          {/* Channel selector */}
          <div className="flex gap-2 mt-3">
            {['in_app', 'telegram', 'email'].map(ch => (
              <button
                key={ch}
                onClick={() => toggleChannel(ch)}
                className={`text-xs px-3 py-1.5 rounded-lg border transition-all ${
                  channels.includes(ch)
                    ? 'border-brand-500 bg-brand-500/20 text-brand-300'
                    : 'border-white/10 text-slate-500 hover:border-white/20'
                }`}
              >
                {ch === 'in_app' ? '🔔 In-app' : ch === 'telegram' ? '✈️ Telegram' : '📧 Email'}
              </button>
            ))}
          </div>
        </div>

        {/* Alert List */}
        <div className="space-y-3">
          {isLoading && <p className="text-sm text-slate-500">Loading alerts…</p>}
          {alerts.length === 0 && !isLoading && (
            <div className="card text-center py-12">
              <Bell size={32} className="mx-auto text-slate-600 mb-3" />
              <p className="text-slate-500 text-sm">No alerts yet. Create one above.</p>
            </div>
          )}
          {alerts.map((a: {
            id: string
            symbol: string
            condition: string
            params: Record<string, number>
            status: string
            channels: string[]
            triggered_at: string | null
          }) => (
            <div key={a.id} className="card flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <Bell size={15} className="text-brand-400 shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white">
                    {a.symbol} —{' '}
                    <span className="text-slate-400 font-normal">
                      {a.condition.replace('_', ' ')} {a.params.threshold ?? a.params.value ?? a.params.multiplier}
                    </span>
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">{a.channels.join(' · ')}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className={STATUS_COLOR[a.status] ?? 'badge-neutral'}>{a.status}</span>
                {a.status !== 'triggered' && (
                  <button
                    onClick={() => patch.mutate({ id: a.id, status: a.status === 'active' ? 'paused' : 'active' })}
                    className="btn-ghost p-1.5"
                    title={a.status === 'active' ? 'Pause' : 'Resume'}
                  >
                    {a.status === 'active' ? <Pause size={14} /> : <Play size={14} />}
                  </button>
                )}
                <button
                  onClick={() => remove.mutate(a.id)}
                  className="btn-ghost p-1.5 hover:text-danger"
                  title="Delete"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppLayout>
  )
}
