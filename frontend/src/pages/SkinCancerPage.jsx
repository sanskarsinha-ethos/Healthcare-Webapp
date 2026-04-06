import { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { skinAPI } from '../services/api'
import LoadingSpinner from '../components/LoadingSpinner'
import toast from 'react-hot-toast'
import { Upload, ImageIcon, CheckCircle, AlertTriangle, Info, RefreshCw } from 'lucide-react'

const CLASS_COLORS = {
  'Melanoma':             '#ef4444',
  'Basal Cell Carcinoma': '#f59e0b',
  'Benign':               '#10b981',
}

function ConfidenceBar({ label, value, color }) {
  return (
    <div className="mb-3">
      <div className="flex justify-between text-xs mb-1">
        <span className="text-slate-300 font-medium">{label}</span>
        <span className="font-bold" style={{ color }}>{(value * 100).toFixed(1)}%</span>
      </div>
      <div className="h-2 rounded-full bg-white/[0.06] overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700 ease-out"
          style={{
            width: `${value * 100}%`,
            background: `linear-gradient(90deg, ${color}99, ${color})`,
          }}
        />
      </div>
    </div>
  )
}

export default function SkinCancerPage() {
  const [file, setFile]       = useState(null)
  const [preview, setPreview] = useState(null)
  const [loading, setLoading] = useState(false)
  const [result, setResult]   = useState(null)

  const onDrop = useCallback(accepted => {
    if (!accepted.length) return
    const f = accepted[0]
    setFile(f)
    setPreview(URL.createObjectURL(f))
    setResult(null)
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/jpeg': [], 'image/png': [] },
    maxFiles: 1,
    multiple: false,
  })

  async function runAnalysis() {
    if (!file) return
    setLoading(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const { data } = await skinAPI.predict(fd)
      setResult(data)
      toast.success('Analysis complete!')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Analysis failed')
    } finally {
      setLoading(false)
    }
  }

  function reset() {
    setFile(null); setPreview(null); setResult(null)
  }

  const UrgencyIcon = result
    ? result.urgency === 'high' ? AlertTriangle
      : result.urgency === 'medium' ? Info
      : CheckCircle
    : null

  return (
    <div className="animate-fade-in max-w-4xl space-y-6">
      {/* Header */}
      <div>
        <h1 className="font-display text-2xl font-bold text-white mb-1">Skin Cancer Detection AI</h1>
        <p className="text-slate-400 text-sm">
          Upload a dermoscopic image. Our pipeline applies Dull Razor hair removal, then CNN classification.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Upload panel */}
        <div className="space-y-4">
          <div
            {...getRootProps()}
            className={`relative rounded-2xl border-2 border-dashed p-8 text-center cursor-pointer transition-all duration-300
              ${isDragActive
                ? 'border-primary bg-primary/10 scale-[1.02]'
                : 'border-white/10 hover:border-primary/50 hover:bg-white/[0.03]'}`}
          >
            <input {...getInputProps()} />
            {preview ? (
              <img src={preview} alt="preview"
                className="mx-auto max-h-48 rounded-xl object-cover shadow-lg" />
            ) : (
              <div className="space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-white/[0.05] flex items-center justify-center mx-auto">
                  <Upload size={24} className="text-primary" />
                </div>
                <div>
                  <p className="text-white font-medium text-sm">Drop image here</p>
                  <p className="text-slate-500 text-xs mt-1">JPEG · PNG · Max 10 MB</p>
                </div>
              </div>
            )}
            {isDragActive && (
              <div className="absolute inset-0 rounded-2xl bg-primary/10 flex items-center justify-center">
                <p className="text-primary font-semibold">Release to upload</p>
              </div>
            )}
          </div>

          {file && (
            <div className="glass rounded-xl px-4 py-3 flex items-center gap-3">
              <ImageIcon size={15} className="text-primary shrink-0" />
              <div className="overflow-hidden flex-1">
                <p className="text-white text-xs font-medium truncate">{file.name}</p>
                <p className="text-slate-500 text-[11px]">{(file.size / 1024).toFixed(1)} KB</p>
              </div>
            </div>
          )}

          <div className="flex gap-3">
            <button
              onClick={runAnalysis}
              disabled={!file || loading}
              className="flex-1 btn-primary flex items-center justify-center gap-2"
            >
              {loading ? <LoadingSpinner size="sm" /> : <Activity size={15} />}
              {loading ? 'Analysing…' : 'Run Analysis'}
            </button>
            {file && (
              <button onClick={reset} className="btn-ghost flex items-center gap-2">
                <RefreshCw size={14} /> Reset
              </button>
            )}
          </div>

          {/* Pipeline info */}
          <div className="glass rounded-xl p-4 space-y-2">
            <p className="text-xs font-semibold text-slate-300 mb-2">Pipeline Steps</p>
            {['Image upload (JPEG/PNG)', 'Dull Razor hair removal (OpenCV)', 'VGG16-style CNN inference', 'Probability calibration'].map((step, i) => (
              <div key={i} className="flex items-center gap-2 text-xs text-slate-400">
                <span className="w-5 h-5 rounded-full bg-primary/20 text-primary text-[10px] flex items-center justify-center shrink-0 font-bold">{i+1}</span>
                {step}
              </div>
            ))}
          </div>
        </div>

        {/* Result panel */}
        <div>
          {loading && (
            <div className="glass rounded-2xl p-10 flex items-center justify-center h-full min-h-[340px]">
              <LoadingSpinner size="lg" label="Running CNN analysis…" />
            </div>
          )}

          {!loading && result && (
            <div className="glass rounded-2xl p-6 space-y-5 animate-slide-up">
              {/* Main prediction */}
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center"
                  style={{ background: `${result.color}20`, border: `1px solid ${result.color}40` }}>
                  <UrgencyIcon size={20} style={{ color: result.color }} />
                </div>
                <div>
                  <p className="text-white font-display font-bold text-xl">{result.prediction}</p>
                  <p className="text-xs font-semibold uppercase tracking-wider mt-0.5"
                    style={{ color: result.color }}>
                    {result.urgency} urgency · {(result.confidence * 100).toFixed(1)}% confidence
                  </p>
                </div>
              </div>

              <p className="text-slate-400 text-sm leading-relaxed border-l-2 pl-3"
                style={{ borderColor: result.color + '60' }}>
                {result.description}
              </p>

              {/* Confidence bars */}
              <div>
                <p className="text-xs font-semibold text-slate-300 mb-3">Class Probabilities</p>
                {Object.entries(result.probabilities).map(([cls, prob]) => (
                  <ConfidenceBar key={cls} label={cls} value={prob}
                    color={CLASS_COLORS[cls] || '#00d4ff'} />
                ))}
              </div>

              {/* Meta */}
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/[0.06]">
                {[
                  ['Patient ID', result.patient_id?.slice(0, 8) + '…'],
                  ['Preprocessing', result.preprocessing_applied ? 'Dull Razor ✓' : 'None'],
                  ['Filename', result.filename],
                  ['Timestamp', new Date(result.timestamp).toLocaleTimeString()],
                ].map(([k, v]) => (
                  <div key={k}>
                    <p className="text-[10px] text-slate-500 uppercase tracking-wider">{k}</p>
                    <p className="text-xs text-white font-medium truncate">{v}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {!loading && !result && (
            <div className="glass rounded-2xl p-10 flex flex-col items-center justify-center h-full min-h-[340px] text-center gap-3">
              <div className="w-16 h-16 rounded-2xl bg-white/[0.04] flex items-center justify-center">
                <ImageIcon size={28} className="text-slate-600" />
              </div>
              <p className="text-slate-500 text-sm">Upload an image and click<br />Run Analysis to see results</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function Activity({ size, className }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
      className={className}>
      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
    </svg>
  )
}
