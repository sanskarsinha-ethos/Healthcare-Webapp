import { useState } from 'react'
import { cdssAPI } from '../services/api'
import LoadingSpinner from '../components/LoadingSpinner'
import toast from 'react-hot-toast'
import {
  Brain, Send, Trash2, AlertTriangle, CheckCircle,
  Info, Activity, ShieldCheck,
} from 'lucide-react'

const FIELDS = [
  { name: 'age',                       label: 'Age',             type: 'number', placeholder: '55',  min: 1,   max: 120 },
  { name: 'gender',                    label: 'Gender',          type: 'select', options: [{ v: 0, l: 'Female' }, { v: 1, l: 'Male' }] },
  { name: 'blood_pressure_systolic',   label: 'BP Systolic',     type: 'number', placeholder: '130', min: 60,  max: 250 },
  { name: 'blood_pressure_diastolic',  label: 'BP Diastolic',    type: 'number', placeholder: '85',  min: 40,  max: 150 },
  { name: 'cholesterol',               label: 'Cholesterol',     type: 'number', placeholder: '210', min: 80,  max: 500 },
  { name: 'blood_sugar',               label: 'Blood Sugar',     type: 'number', placeholder: '110', min: 50,  max: 600 },
  { name: 'heart_rate',                label: 'Heart Rate',      type: 'number', placeholder: '75',  min: 30,  max: 220 },
  { name: 'bmi',                       label: 'BMI',             type: 'number', placeholder: '26',  min: 10,  max: 70,  step: 0.1 },
  { name: 'smoking',                   label: 'Smoking',         type: 'select', options: [{ v: 0, l: 'No' }, { v: 1, l: 'Yes' }] },
  { name: 'diabetes',                  label: 'Diabetes',        type: 'select', options: [{ v: 0, l: 'No' }, { v: 1, l: 'Yes' }] },
]

const DEFAULTS = {
  age: 55, gender: 1, blood_pressure_systolic: 130, blood_pressure_diastolic: 85,
  cholesterol: 210, blood_sugar: 115, heart_rate: 78, bmi: 27.5, smoking: 0, diabetes: 0,
}

const RISK_ICON = { 'Low Risk': CheckCircle, 'Moderate Risk': Info, 'High Risk': AlertTriangle }

export default function CDSSPage() {
  const [form, setForm]         = useState(DEFAULTS)
  const [loading, setLoading]   = useState(false)
  const [result, setResult]     = useState(null)
  const [unlearnId, setUnlearnId] = useState('')
  const [unlearnLoading, setUnlearnLoading] = useState(false)

  function onChange(e) {
    const { name, value, type } = e.target
    setForm(p => ({ ...p, [name]: type === 'number' ? parseFloat(value) || 0 : parseInt(value) }))
  }

  async function submit(e) {
    e.preventDefault()
    setLoading(true)
    try {
      const { data } = await cdssAPI.predict({ ...form, patient_id: `P-${Date.now()}` })
      setResult(data)
      setUnlearnId(data.patient_id)
      toast.success('Prediction complete!')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Prediction failed')
    } finally {
      setLoading(false)
    }
  }

  async function handleUnlearn() {
    if (!unlearnId) return
    setUnlearnLoading(true)
    try {
      const { data } = await cdssAPI.unlearn({ patient_id: unlearnId, reason: 'GDPR right to erasure' })
      toast.success(data.message)
      setResult(prev => prev ? { ...prev, unlearn_result: data } : prev)
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Unlearning failed')
    } finally {
      setUnlearnLoading(false)
    }
  }

  const RiskIcon = result ? (RISK_ICON[result.prediction] || Activity) : Activity

  return (
    <div className="animate-fade-in max-w-6xl space-y-6">
      {/* Header */}
      <div>
        <h1 className="font-display text-2xl font-bold text-white mb-1">
          Clinical Decision Support + <span className="gradient-text">Explainable AI</span>
        </h1>
        <p className="text-slate-400 text-sm">
          Enter patient vitals to get risk predictions with SHAP &amp; LIME explanations. Trigger SISA machine unlearning to remove patient data.
        </p>
      </div>

      <div className="grid lg:grid-cols-5 gap-6">
        {/* ── Input Form ── */}
        <form onSubmit={submit} className="lg:col-span-2 glass rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2 mb-2">
            <Brain size={16} className="text-indigo" />
            <p className="text-sm font-semibold text-white">Patient Data</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {FIELDS.map(f => (
              <div key={f.name}>
                <label className="block text-[11px] text-slate-400 mb-1 font-medium">{f.label}</label>
                {f.type === 'select' ? (
                  <select name={f.name} value={form[f.name]} onChange={onChange}
                    className="input-glass text-sm appearance-none cursor-pointer">
                    {f.options.map(o => <option key={o.v} value={o.v}>{o.l}</option>)}
                  </select>
                ) : (
                  <input type="number" name={f.name} value={form[f.name]} onChange={onChange}
                    placeholder={f.placeholder} min={f.min} max={f.max} step={f.step || 1}
                    className="input-glass text-sm" required />
                )}
              </div>
            ))}
          </div>

          <button type="submit" disabled={loading} className="w-full btn-primary flex items-center justify-center gap-2">
            {loading ? <LoadingSpinner size="sm" /> : <Send size={14} />}
            {loading ? 'Analysing…' : 'Get Prediction'}
          </button>

          {/* Unlearning section */}
          {result && (
            <div className="pt-4 border-t border-white/[0.06] space-y-3">
              <p className="text-xs font-semibold text-slate-300 flex items-center gap-2">
                <ShieldCheck size={13} className="text-warning" /> Machine Unlearning (SISA)
              </p>
              <p className="text-[11px] text-slate-500">
                Remove patient <span className="text-white font-mono">{unlearnId?.slice(0, 12)}…</span> from model shards.
              </p>
              <button type="button" onClick={handleUnlearn} disabled={unlearnLoading}
                className="w-full btn-ghost flex items-center justify-center gap-2 text-danger border-danger/30 hover:bg-danger/10">
                {unlearnLoading ? <LoadingSpinner size="sm" /> : <Trash2 size={14} />}
                {unlearnLoading ? 'Unlearning…' : 'Trigger Unlearning'}
              </button>
              {result.unlearn_result && (
                <div className="glass rounded-xl p-3 text-xs space-y-1">
                  <p className="text-success font-medium">✓ {result.unlearn_result.message}</p>
                  <p className="text-slate-400">Accuracy: {result.unlearn_result.accuracy_before}% → {result.unlearn_result.accuracy_after}%</p>
                  <p className="text-slate-400">Drift: {Math.abs(result.unlearn_result.accuracy_before - result.unlearn_result.accuracy_after).toFixed(2)}%</p>
                </div>
              )}
            </div>
          )}
        </form>

        {/* ── Results ── */}
        <div className="lg:col-span-3 space-y-5">
          {loading && (
            <div className="glass rounded-2xl p-16 flex items-center justify-center">
              <LoadingSpinner size="lg" label="Computing SHAP + LIME explanations…" />
            </div>
          )}

          {!loading && result && (
            <>
              {/* Prediction card */}
              <div className="glass rounded-2xl p-5 animate-slide-up">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center"
                    style={{ background: `${result.class_color}20`, border: `1px solid ${result.class_color}40` }}>
                    <RiskIcon size={22} style={{ color: result.class_color }} />
                  </div>
                  <div className="flex-1">
                    <p className="font-display font-bold text-xl text-white">{result.prediction}</p>
                    <p className="text-xs mt-0.5" style={{ color: result.class_color }}>
                      {(result.confidence * 100).toFixed(1)}% confidence · Accuracy: {result.model_accuracy}%
                    </p>
                  </div>
                </div>

                {/* Probability bars */}
                <div className="mt-4 space-y-2">
                  {Object.entries(result.probabilities).map(([cls, prob]) => {
                    const clr = cls === 'Low Risk' ? '#10b981' : cls === 'Moderate Risk' ? '#f59e0b' : '#ef4444'
                    return (
                      <div key={cls}>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-slate-300">{cls}</span>
                          <span className="font-bold" style={{ color: clr }}>{(prob * 100).toFixed(1)}%</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                          <div className="h-full rounded-full transition-all duration-700"
                            style={{ width: `${prob * 100}%`, background: clr }} />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* SHAP plot */}
              {result.shap_plot && (
                <div className="glass rounded-2xl p-5 animate-slide-up">
                  <p className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-primary inline-block" /> SHAP Feature Importance
                  </p>
                  <img src={`data:image/png;base64,${result.shap_plot}`} alt="SHAP"
                    className="w-full rounded-xl" />
                </div>
              )}

              {/* LIME plot */}
              {result.lime_plot && (
                <div className="glass rounded-2xl p-5 animate-slide-up">
                  <p className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-indigo inline-block" /> LIME Local Explanation
                  </p>
                  <img src={`data:image/png;base64,${result.lime_plot}`} alt="LIME"
                    className="w-full rounded-xl" />
                </div>
              )}
            </>
          )}

          {!loading && !result && (
            <div className="glass rounded-2xl p-16 flex flex-col items-center justify-center text-center gap-3">
              <div className="w-16 h-16 rounded-2xl bg-white/[0.04] flex items-center justify-center">
                <Brain size={28} className="text-slate-600" />
              </div>
              <p className="text-slate-500 text-sm">Enter patient data and click<br />Get Prediction to see XAI results</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
