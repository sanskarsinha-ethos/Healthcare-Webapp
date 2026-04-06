import { useState, useEffect } from 'react'
import { cdssAPI } from '../services/api'
import LoadingSpinner from '../components/LoadingSpinner'
import toast from 'react-hot-toast'
import { FileSearch, RefreshCw, ShieldCheck, Clock, User, Cpu } from 'lucide-react'

export default function AuditLogPage() {
  const [logs, setLogs]       = useState([])
  const [loading, setLoading] = useState(true)

  async function fetchLogs() {
    setLoading(true)
    try {
      const { data } = await cdssAPI.auditLog()
      setLogs(data.logs || [])
    } catch (err) {
      toast.error('Failed to load audit log')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchLogs() }, [])

  return (
    <div className="animate-fade-in max-w-5xl space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-white mb-1">
            Machine Unlearning <span className="gradient-text">Audit Log</span>
          </h1>
          <p className="text-slate-400 text-sm">
            Complete audit trail of SISA-based patient data removal. Demonstrates GDPR right-to-erasure compliance.
          </p>
        </div>
        <button onClick={fetchLogs} className="btn-ghost flex items-center gap-2 text-xs shrink-0">
          <RefreshCw size={13} /> Refresh
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-4">
        <div className="glass rounded-xl p-4">
          <p className="text-xs text-slate-500 mb-1">Total Unlearning Events</p>
          <p className="text-2xl font-bold font-display text-primary">{logs.length}</p>
        </div>
        <div className="glass rounded-xl p-4">
          <p className="text-xs text-slate-500 mb-1">Avg Accuracy Drift</p>
          <p className="text-2xl font-bold font-display text-success">
            {logs.length ? (
              logs.reduce((s, l) => s + Math.abs((l.accuracy_before || 0) - (l.accuracy_after || 0)), 0) / logs.length
            ).toFixed(2) + '%' : '—'}
          </p>
        </div>
        <div className="glass rounded-xl p-4">
          <p className="text-xs text-slate-500 mb-1">Method</p>
          <p className="text-lg font-bold font-display text-indigo">SISA</p>
          <p className="text-[10px] text-slate-500">Sharded Isolated Sliced Aggregated</p>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="glass rounded-2xl p-16 flex items-center justify-center">
          <LoadingSpinner size="md" label="Loading audit log…" />
        </div>
      ) : logs.length === 0 ? (
        <div className="glass rounded-2xl p-16 flex flex-col items-center justify-center text-center gap-3">
          <div className="w-16 h-16 rounded-2xl bg-white/[0.04] flex items-center justify-center">
            <FileSearch size={28} className="text-slate-600" />
          </div>
          <p className="text-slate-500 text-sm">No unlearning events yet.<br />Go to CDSS + XAI and trigger an unlearning action.</p>
        </div>
      ) : (
        <div className="glass rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/[0.06]">
                  {['Timestamp', 'Patient ID', 'Performed By', 'Accuracy Before', 'Accuracy After', 'Drift', 'Status'].map(h => (
                    <th key={h} className="text-left px-5 py-3 text-[11px] text-slate-500 font-semibold uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {logs.map((log, i) => {
                  const drift = Math.abs((log.accuracy_before || 0) - (log.accuracy_after || 0)).toFixed(2)
                  return (
                    <tr key={log.id || i}
                      className="border-b border-white/[0.04] hover:bg-white/[0.03] transition-colors">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2 text-xs text-slate-300">
                          <Clock size={12} className="text-slate-500" />
                          {log.timestamp ? new Date(log.timestamp).toLocaleString() : '—'}
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        <span className="text-xs text-white font-mono bg-white/[0.05] px-2 py-1 rounded">
                          {log.patient_id?.slice(0, 12)}…
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2 text-xs text-slate-400">
                          <User size={12} /> {log.performed_by || '—'}
                        </div>
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-300 font-medium">{log.accuracy_before}%</td>
                      <td className="px-5 py-3 text-xs text-slate-300 font-medium">{log.accuracy_after}%</td>
                      <td className="px-5 py-3">
                        <span className={`text-xs font-bold ${parseFloat(drift) < 1 ? 'text-success' : 'text-warning'}`}>
                          {drift}%
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-1 rounded-full bg-success/15 text-success">
                          <ShieldCheck size={11} /> {log.status}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Info box */}
      <div className="glass rounded-xl p-4 flex items-start gap-3">
        <Cpu size={15} className="text-indigo shrink-0 mt-0.5" />
        <div className="text-xs text-slate-400 leading-relaxed">
          <strong className="text-slate-300">SISA Unlearning:</strong> Patient data is stored across isolated shards.
          When a deletion request is received, only the affected shard is retrained — avoiding full model retraining.
          Accuracy degradation is kept within <strong className="text-success">1%</strong>.
        </div>
      </div>
    </div>
  )
}
