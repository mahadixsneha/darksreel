export default function Splash() {
  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center z-50"
      style={{ background: '#0d0d0d' }}>
      <div style={{ textAlign: 'center', animation: 'scaleIn 0.4s cubic-bezier(0.34,1.56,0.64,1)' }}>
        <div style={{
          width: 64, height: 64, borderRadius: 20,
          background: 'rgba(255,45,85,0.1)',
          border: '1px solid rgba(255,45,85,0.2)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          margin: '0 auto 20px',
        }}>
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14H9V8h2v8zm4 0h-2V8h2v8z" fill="#ff2d55"/>
          </svg>
        </div>
        <h1 style={{ fontSize: 28, fontWeight: 900, color: '#fff', letterSpacing: '-0.02em', margin: 0 }}>
          MrDevil<span style={{ color: '#ff2d55' }}>Ex</span>
        </h1>
        <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.2)', marginTop: 6, textTransform: 'uppercase', letterSpacing: '0.2em' }}>
          Social
        </p>
        <div style={{ marginTop: 32, width: 120, height: 2, background: 'rgba(255,255,255,0.05)', borderRadius: 99, overflow: 'hidden', margin: '28px auto 0' }}>
          <div style={{
            height: '100%', background: '#ff2d55', borderRadius: 99,
            animation: 'slideRight 1.2s ease-in-out forwards',
          }} />
        </div>
      </div>
      <style>{`
        @keyframes slideRight { from { width: 0% } to { width: 100% } }
      `}</style>
    </div>
  );
}
