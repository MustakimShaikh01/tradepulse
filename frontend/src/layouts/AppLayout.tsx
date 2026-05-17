import { ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Star, Briefcase, Bell, Sparkles, Settings, LogOut } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import clsx from 'clsx'

const NAV = [
  { to: '/',          icon: LayoutDashboard, label: 'Dashboard'  },
  { to: '/watchlist', icon: Star,            label: 'Watchlist'  },
  { to: '/portfolio', icon: Briefcase,       label: 'Portfolio'  },
  { to: '/alerts',    icon: Bell,            label: 'Alerts'     },
  { to: '/ai',        icon: Sparkles,        label: 'AI Insights'},
]

export default function AppLayout({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const navigate     = useNavigate()
  const logout       = useAuthStore((s) => s.logout)

  const handleLogout = () => { logout(); navigate('/login') }

  return (
    <div className="flex h-screen overflow-hidden bg-[#0f0f14]">
      {/* Sidebar */}
      <aside className="w-60 flex flex-col border-r border-white/10 bg-white/3 shrink-0">
        {/* Logo */}
        <div className="px-6 py-5 border-b border-white/10">
          <span className="text-lg font-bold text-white tracking-tight">
            Trade<span className="text-brand-500">Pulse</span>
            <span className="ml-1 text-xs font-medium text-brand-400 bg-brand-500/10 px-1.5 py-0.5 rounded-full">AI</span>
          </span>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV.map(({ to, icon: Icon, label }) => (
            <Link
              key={to}
              to={to}
              className={clsx(
                'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150',
                pathname === to
                  ? 'bg-brand-600/20 text-brand-400 border border-brand-500/30'
                  : 'text-slate-400 hover:text-white hover:bg-white/6'
              )}
            >
              <Icon size={17} />
              {label}
            </Link>
          ))}
        </nav>

        {/* Footer */}
        <div className="px-3 py-4 border-t border-white/10 space-y-1">
          <Link to="/settings" className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-slate-400 hover:text-white hover:bg-white/6 transition-all">
            <Settings size={17} /> Settings
          </Link>
          <button onClick={handleLogout} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-slate-400 hover:text-danger hover:bg-red-500/10 transition-all">
            <LogOut size={17} /> Logout
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-y-auto">
        {children}
      </main>
    </div>
  )
}
