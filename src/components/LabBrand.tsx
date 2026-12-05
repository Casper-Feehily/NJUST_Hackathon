export function LabBrand({ heading = true }: { heading?: boolean }) {
  const Title = heading ? 'h1' : 'div'
  return (
  <div className="brand-lockup">
    <div className="brand-mark">
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="15" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <circle cx="24" cy="24" r="5" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <path d="M24 3v9M24 36v9M3 24h9M36 24h9" stroke="currentColor" strokeWidth="1.4" />
        <path d="M13.8 13.8l6.4 6.4M34.2 34.2l-6.4-6.4M34.2 13.8l-6.4 6.4M13.8 34.2l6.4-6.4" stroke="currentColor" strokeWidth=".9" strokeOpacity=".55" />
      </svg>
    </div>
    <div className="brand-copy">
      <div className="brand-kicker">NJUST 48H HACKATHON · EXPERIMENT 04</div>
      <Title className="brand-title">微米公差下的锁芯 <span>X 光室</span></Title>
      <div className="brand-sub">MICRON TOLERANCE LOCK LAB <i /> INTERACTIVE SCIENCE BENCH</div>
    </div>
  </div>
  )
}
