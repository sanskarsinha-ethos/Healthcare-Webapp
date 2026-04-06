export default function LoadingSpinner({ size = 'md', label = '' }) {
  const sz = { sm: 'w-5 h-5', md: 'w-9 h-9', lg: 'w-14 h-14' }[size]

  return (
    <div className="flex flex-col items-center justify-center gap-3">
      <div className={`${sz} relative`}>
        {/* Outer ring */}
        <div className={`${sz} rounded-full border-2 border-white/10 absolute`} />
        {/* Spinning arc */}
        <div
          className={`${sz} rounded-full border-2 border-transparent border-t-primary animate-spin absolute`}
        />
        {/* Inner glow */}
        <div
          className={`${sz} rounded-full absolute`}
          style={{ background: 'radial-gradient(circle, rgba(0,212,255,0.10) 0%, transparent 70%)' }}
        />
      </div>
      {label && <p className="text-slate-400 text-sm animate-pulse">{label}</p>}
    </div>
  )
}
