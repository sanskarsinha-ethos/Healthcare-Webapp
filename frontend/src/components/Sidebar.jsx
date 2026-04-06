import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  Activity, Brain, FileSearch, LayoutDashboard,
  LogOut, Shield, Stethoscope, ChevronRight,
} from 'lucide-react'

const nav = [
  { to: '/dashboard',            label: 'Overview',        icon: LayoutDashboard },
  { to: '/dashboard/skin',       label: 'Skin Cancer AI',  icon: Stethoscope     },
  { to: '/dashboard/cdss',       label: 'CDSS + XAI',      icon: Brain           },
  { to: '/dashboard/audit',      label: 'Audit Log',       icon: FileSearch      },
]

export default function Sidebar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <aside className="flex flex-col w-64 min-h-screen glass border-r border-white/[0.06] py-6 px-4 shrink-0">
      {/* Brand */}
      <div className="flex items-center gap-3 px-2 mb-8">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center"
          style={{ background: 'linear-gradient(135deg,#00d4ff,#6366f1)' }}>
          <Activity size={18} className="text-white" />
        </div>
        <div>
          <p className="font-display font-bold text-white text-base leading-tight">HealthAI</p>
          <p className="text-[10px] text-slate-500 leading-tight tracking-wider uppercase">Clinical Suite</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1">
        {nav.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/dashboard'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group
              ${isActive
                ? 'bg-white/10 text-white border border-white/10'
                : 'text-slate-400 hover:text-white hover:bg-white/[0.05]'}`
            }
          >
            {({ isActive }) => (
              <>
                <Icon size={16} className={isActive ? 'text-primary' : 'group-hover:text-primary transition-colors'} />
                <span className="flex-1">{label}</span>
                {isActive && <ChevronRight size={14} className="text-primary opacity-60" />}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Security badge */}
      <div className="my-4 px-3 py-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06]">
        <div className="flex items-center gap-2">
          <Shield size={13} className="text-success" />
          <span className="text-[11px] text-slate-500">HIPAA-ready · JWT secured</span>
        </div>
      </div>

      {/* User + Logout */}
      <div className="glass rounded-xl px-3 py-3 mt-auto">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold text-white"
            style={{ background: 'linear-gradient(135deg,#6366f1,#00d4ff)' }}>
            {user?.name?.[0]?.toUpperCase() ?? 'U'}
          </div>
          <div className="overflow-hidden">
            <p className="text-white text-xs font-semibold truncate">{user?.name}</p>
            <p className="text-slate-500 text-[10px] truncate">{user?.email}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-slate-400
                     hover:text-danger hover:bg-danger/10 transition-all duration-200"
        >
          <LogOut size={13} />
          Sign out
        </button>
      </div>
    </aside>
  )
}
