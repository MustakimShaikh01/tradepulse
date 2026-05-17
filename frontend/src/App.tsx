import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Suspense, lazy } from 'react'

const Dashboard   = lazy(() => import('@/pages/Dashboard'))
const Watchlist   = lazy(() => import('@/pages/Watchlist'))
const Portfolio   = lazy(() => import('@/pages/Portfolio'))
const Alerts      = lazy(() => import('@/pages/Alerts'))
const AIInsights  = lazy(() => import('@/pages/AIInsights'))
const Login       = lazy(() => import('@/pages/Login'))

function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<div className="flex items-center justify-center h-screen text-slate-400">Loading…</div>}>
        <Routes>
          <Route path="/login"      element={<Login />} />
          <Route path="/"           element={<Dashboard />} />
          <Route path="/watchlist"  element={<Watchlist />} />
          <Route path="/portfolio"  element={<Portfolio />} />
          <Route path="/alerts"     element={<Alerts />} />
          <Route path="/ai"         element={<AIInsights />} />
          <Route path="*"           element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}

export default App
