import { useState, useRef, useEffect } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import AppLayout from '@/layouts/AppLayout'
import api from '@/services/api'
import { Sparkles, TrendingUp, TrendingDown, Minus, Send, RefreshCw } from 'lucide-react'

const SENTIMENT_ICON = { bullish: TrendingUp, bearish: TrendingDown, neutral: Minus }
const SENTIMENT_COLOR = { bullish: 'text-success', bearish: 'text-danger', neutral: 'text-slate-400' }

interface ChatMessage { role: 'user' | 'ai'; text: string }

const QUICK_PROMPTS = [
  'Which stocks are bullish today?',
  'Which stocks are oversold?',
  'IT sector overview',
  'High volume stocks',
  'Market summary today',
  'Suggest a portfolio',
]

export default function AIInsights() {
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'ai', text: 'Hello! I am TradePulse AI. Ask me about any stock, sector, RSI scan, volume movers, or market summary.' }
  ])
  const [input, setInput] = useState('')

  const { data: summary, isLoading: summaryLoading } = useQuery({
    queryKey: ['ai-summary'],
    queryFn:  () => api.get('/ai/summary').then(r => r.data),
    staleTime: 5 * 60_000,
    refetchInterval: 5 * 60_000,
  })

  const { data: trending, refetch: refetchTrending } = useQuery({
    queryKey: ['trending'],
    queryFn:  () => api.get('/ai/trending').then(r => r.data),
    refetchInterval: 60_000,
  })

  const chat = useMutation({
    mutationFn: (message: string) => api.post('/ai/chat', { message }).then(r => r.data),
    onSuccess: (data) => {
      setMessages(prev => [...prev, { role: 'ai', text: data.reply }])
    },
    onError: () => {
      setMessages(prev => [...prev, { role: 'ai', text: 'Sorry, I encountered an error. Please try again.' }])
    },
  })

  // Auto-scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, chat.isPending])

  const sendMessage = (text?: string) => {
    const msg = text ?? input
    if (!msg.trim()) return
    setMessages(prev => [...prev, { role: 'user', text: msg }])
    chat.mutate(msg)
    setInput('')
  }

  const SentIcon = SENTIMENT_ICON[(summary?.sentiment as keyof typeof SENTIMENT_ICON) ?? 'neutral']

  return (
    <AppLayout>
      <div className="p-6 max-w-6xl mx-auto h-[calc(100vh-80px)] flex flex-col gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">AI Insights</h1>
          <p className="text-sm text-slate-500 mt-0.5">Market intelligence powered by TradePulse AI</p>
        </div>

        <div className="flex gap-4 flex-1 min-h-0">

          {/* Left panel — fixed height, scrolls internally */}
          <div className="w-64 shrink-0 flex flex-col gap-3 overflow-y-auto">
            {/* Market Summary */}
            <div className="card shrink-0">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles size={13} className="text-brand-400" />
                <h2 className="text-xs font-semibold text-white uppercase tracking-wider">Today's Summary</h2>
              </div>
              {summaryLoading ? (
                <div className="space-y-2 animate-pulse">
                  {[80, 60, 70].map(w => <div key={w} className="h-2.5 bg-white/5 rounded" style={{ width: `${w}%` }} />)}
                </div>
              ) : summary ? (
                <>
                  <p className="text-xs text-slate-300 leading-relaxed">{summary.summary}</p>
                  <div className="mt-3 flex items-center gap-2">
                    <SentIcon size={12} className={SENTIMENT_COLOR[summary.sentiment as keyof typeof SENTIMENT_COLOR] ?? 'text-slate-400'} />
                    <span className={`text-xs font-medium capitalize ${SENTIMENT_COLOR[summary.sentiment as keyof typeof SENTIMENT_COLOR]}`}>
                      {summary.sentiment}
                    </span>
                    <span className="text-xs text-slate-600">· {Math.round(summary.confidence * 100)}%</span>
                  </div>
                </>
              ) : null}
            </div>

            {/* Trending */}
            <div className="card shrink-0">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-xs font-semibold text-white uppercase tracking-wider">🔥 Trending</h2>
                <button onClick={() => refetchTrending()} className="btn-ghost p-0.5"><RefreshCw size={11} /></button>
              </div>
              <div className="space-y-2">
                {trending?.trending?.map((s: { symbol: string; change_pct: number; signal: string }) => {
                  const Icon = s.signal === 'bullish' ? TrendingUp : TrendingDown
                  return (
                    <button key={s.symbol} onClick={() => sendMessage(`Analyse ${s.symbol}`)}
                      className="w-full flex items-center justify-between hover:bg-white/5 rounded-lg px-1.5 py-1 transition-all">
                      <div className="flex items-center gap-1.5">
                        <Icon size={11} className={s.signal === 'bullish' ? 'text-success' : 'text-danger'} />
                        <span className="text-xs font-medium text-white">{s.symbol}</span>
                      </div>
                      <span className={`text-xs font-mono ${s.change_pct >= 0 ? 'text-success' : 'text-danger'}`}>
                        {s.change_pct >= 0 ? '+' : ''}{s.change_pct.toFixed(2)}%
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Quick prompts */}
            <div className="card shrink-0">
              <h2 className="text-xs font-semibold text-white uppercase tracking-wider mb-2">Quick Ask</h2>
              <div className="flex flex-col gap-1">
                {QUICK_PROMPTS.map(p => (
                  <button key={p} onClick={() => sendMessage(p)}
                    className="text-left text-xs text-slate-400 hover:text-white hover:bg-white/5 rounded-lg px-2 py-1.5 transition-all">
                    {p}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right: AI Chat — fixed height, messages scroll internally */}
          <div className="flex-1 card flex flex-col min-h-0">
            <div className="flex items-center gap-2 mb-3 pb-3 border-b border-white/10 shrink-0">
              <div className="w-2 h-2 rounded-full bg-success animate-pulse" />
              <h2 className="text-sm font-semibold text-white">AI Trading Assistant</h2>
              <span className="text-xs text-slate-600">· TradePulse AI v2</span>
              <button onClick={() => setMessages([{ role: 'ai', text: 'Chat cleared. How can I help you?' }])}
                className="ml-auto text-xs text-slate-600 hover:text-slate-400">Clear</button>
            </div>

            {/* SCROLLABLE message area — fixed height */}
            <div className="flex-1 overflow-y-auto space-y-3 pr-2 min-h-0">
              {messages.map((m, i) => (
                <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[78%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-line ${
                    m.role === 'user'
                      ? 'bg-brand-600 text-white rounded-br-sm'
                      : 'bg-white/5 text-slate-300 border border-white/10 rounded-bl-sm'
                  }`}>
                    {m.text}
                  </div>
                </div>
              ))}
              {chat.isPending && (
                <div className="flex justify-start">
                  <div className="bg-white/5 border border-white/10 rounded-2xl rounded-bl-sm px-4 py-3">
                    <div className="flex gap-1">
                      {[0,1,2].map(i => <span key={i} className="w-1.5 h-1.5 bg-brand-400 rounded-full animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />)}
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input — always at bottom */}
            <div className="flex gap-2 mt-3 shrink-0">
              <input
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()}
                placeholder="Ask: 'Analyse INFY', 'IT sector', 'Oversold stocks'…"
                className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-brand-500"
              />
              <button onClick={() => sendMessage()} disabled={!input.trim() || chat.isPending}
                className="btn-primary px-4 disabled:opacity-40">
                <Send size={15} />
              </button>
            </div>
          </div>

        </div>
      </div>
    </AppLayout>
  )
}
