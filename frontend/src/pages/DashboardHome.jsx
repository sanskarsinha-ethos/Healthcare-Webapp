import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'
import { Activity, Brain, FileSearch, Stethoscope, ArrowRight, ShieldCheck } from 'lucide-react'

const cards = [
  {
    title: 'Skin Cancer AI',
    desc:  'Upload dermoscopic images for CNN-based classification of Melanoma, BCC, and Benign lesions.',
    icon:  Stethoscope,
    color: '#00d4ff',
    path:  '/dashboard/skin',
    badge: '~92% Accuracy',
  },
  {
    title: 'CDSS + XAI',
    desc:  'Clinical Decision Support with SHAP & LIME explainability for patient risk stratification.',
    icon:  Brain,
    color: '#6366f1',
    path:  '/dashboard/cdss',
    badge: 'Explainable AI',
  },
  {
    title: 'Audit Log',
    desc:  'Machine unlearning audit trail. View SISA-based data removal history and model accuracy.',
    icon:  FileSearch,
    color: '#10b981',
    path:  '/dashboard/audit',
    badge: 'GDPR-ready',
  },
]

const stats = [
  { label: 'Skin Cancer Accuracy',  value: '~92%',  icon: Activity,    color: '#00d4ff' },
  { label: 'XAI Model Accuracy',    value: '~89%',  icon: Brain,       color: '#6366f1' },
  { label: 'Unlearning Drift',      value: '<1%',   icon: ShieldCheck, color: '#10b981' },
  { label: 'Avg Response Time',     value: '<5s',   icon: Activity,    color: '#f59e0b' },
]

export default function DashboardHome() {
  const { user } = useAuth()
  const nav = useNavigate()
  const hour = new Date().getHours()
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'

  return (
    <div className="animate-fade-in space-y-8 max-w-5xl">
      {/* Header */}
      <div>
        <p className="text-slate-500 text-sm font-medium mb-1">{greet},</p>
        <h1 className="font-display text-3xl font-bold text-white">
          Welcome back, <span className="gradient-text">{user?.name?.split(' ')[0]}</span> 👋
        </h1>
        <p className="text-slate-400 mt-2 text-sm">
          Your AI-powered healthcare dashboard. Analyse images, assess patient risk, and maintain full explainability.
        </p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="glass rounded-2xl p-4 hover:scale-[1.02] transition-transform duration-200">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center"
                style={{ background: `${color}20` }}>
                <Icon size={15} style={{ color }} />
              </div>
            </div>
            <p className="text-2xl font-bold font-display" style={{ color }}>{value}</p>
            <p className="text-slate-400 text-xs mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Module cards */}
      <div className="grid gap-5 md:grid-cols-3">
        {cards.map(({ title, desc, icon: Icon, color, path, badge }) => (
          <button
            key={title}
            onClick={() => nav(path)}
            className="glass rounded-2xl p-6 text-left group hover:scale-[1.02] transition-all duration-300 w-full"
            style={{ borderColor: `${color}30` }}
          >
            <div className="flex items-start justify-between mb-4">
              <div className="w-11 h-11 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110 duration-300"
                style={{ background: `${color}18`, border: `1px solid ${color}30` }}>
                <Icon size={20} style={{ color }} />
              </div>
              <span className="text-[10px] font-semibold px-2 py-1 rounded-full"
                style={{ background: `${color}15`, color }}>
                {badge}
              </span>
            </div>
            <h3 className="font-display font-semibold text-white text-base mb-2">{title}</h3>
            <p className="text-slate-400 text-xs leading-relaxed mb-4">{desc}</p>
            <div className="flex items-center gap-1 text-xs font-medium transition-colors group-hover:gap-2 duration-200"
              style={{ color }}>
              Launch module <ArrowRight size={13} />
            </div>
          </button>
        ))}
      </div>

      {/* Bottom info bar */}
      <div className="glass rounded-2xl px-6 py-4 flex flex-wrap items-center gap-6 text-xs text-slate-500">
        <span className="flex items-center gap-2"><ShieldCheck size={13} className="text-success" /> JWT-secured endpoints</span>
        <span className="flex items-center gap-2"><Activity size={13} className="text-primary" /> Real-time inference pipeline</span>
        <span className="flex items-center gap-2"><Brain size={13} className="text-indigo" /> SHAP + LIME XAI</span>
        <span className="flex items-center gap-2"><FileSearch size={13} className="text-warning" /> SISA machine unlearning</span>
      </div>
    </div>
  )
}
