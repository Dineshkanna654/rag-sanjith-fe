import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  MessageSquare,
  Database,
  Activity,
  Shield,
  LogOut,
  ChevronRight,
  Search,
  Settings,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { getToken, clearToken, getRoles } from '../api'

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

const NAV_ITEMS = [
  { path: '/', label: 'AI Assistant', icon: MessageSquare },
  { path: '/knowledge-base', label: 'Knowledge Base', icon: Database },
  { path: '/analytics', label: 'System Health', icon: Activity },
] as const

function pageTitle(pathname: string): string {
  if (pathname === '/settings') return 'Settings'
  const item = NAV_ITEMS.find(n => n.path === pathname)
  return item?.label ?? 'AI Assistant'
}

export default function AppLayout() {
  const user = localStorage.getItem('user')
  const token = getToken()
  const location = useLocation()
  const navigate = useNavigate()

  if (!user || !token) {
    localStorage.removeItem('user')
    clearToken()
    return <Navigate to="/login" replace />
  }

  const handleLogout = () => {
    localStorage.removeItem('user')
    clearToken()
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex h-screen bg-[#F8F9FA] text-[#1A1C1E] font-sans">
      {/* ── Sidebar ──────────────────────────────────────────────────── */}
      <aside className="w-64 bg-white border-r border-[#E1E3E1] flex flex-col shrink-0 hidden md:flex">
        <div className="p-6 flex items-center gap-3">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white">
            <Shield size={20} />
          </div>
          <h1 className="font-bold text-lg tracking-tight">Enterprise RAG</h1>
        </div>

        <nav className="flex-1 px-4 space-y-2">
          {NAV_ITEMS.map(({ path, label, icon: Icon }) => (
            <button
              key={path}
              onClick={() => navigate(path)}
              className={cn(
                'w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all',
                location.pathname === path
                  ? 'bg-indigo-50 text-indigo-700 font-medium'
                  : 'text-gray-500 hover:bg-gray-50'
              )}
            >
              <Icon size={20} />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="px-4 mt-2">
          <button
            onClick={() => navigate('/settings')}
            className={cn(
              'w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all',
              location.pathname === '/settings'
                ? 'bg-indigo-50 text-indigo-700 font-medium'
                : 'text-gray-500 hover:bg-gray-50'
            )}
          >
            <Settings size={20} />
            <span>Settings</span>
          </button>
        </div>

        <div className="p-4 border-t border-[#E1E3E1] space-y-3">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all text-sm"
          >
            <LogOut size={16} />
            <span>Sign out ({user})</span>
          </button>
        </div>
      </aside>

      {/* ── Main Content ─────────────────────────────────────────────── */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="h-16 bg-white border-b border-[#E1E3E1] flex items-center justify-between px-8 shrink-0">
          <div className="flex items-center gap-2 text-sm text-gray-500">
            {/* Mobile nav — cycles through pages */}
            <button
              className="md:hidden mr-2 p-1"
              onClick={() => {
                const idx = NAV_ITEMS.findIndex(n => n.path === location.pathname)
                const next = NAV_ITEMS[(idx + 1) % NAV_ITEMS.length]
                navigate(next.path)
              }}
            >
              <Shield size={20} className="text-indigo-600" />
            </button>
            <span>Workspace</span>
            <ChevronRight size={14} />
            <span className="text-gray-900 font-medium">
              {pageTitle(location.pathname)}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <div className="relative hidden sm:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
              <input
                type="text"
                placeholder="Search documents..."
                className="pl-10 pr-4 py-2 bg-gray-100 border-none rounded-full text-sm w-64 focus:ring-2 focus:ring-indigo-500 transition-all outline-none"
              />
            </div>
            <button onClick={() => navigate('/settings')} className="p-2 text-gray-500 hover:bg-gray-100 rounded-full transition-all">
              <Settings size={20} />
            </button>
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-white text-xs font-bold">
              {user.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <div className="flex-1 overflow-y-auto p-8">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
