export default function RiskGauge({ score, label, sublabel }) {
  const color = score > 0.65 ? '#dc2626' : score > 0.35 ? '#d97706' : '#16a34a'

  function polarToCartesian(cx, cy, r, angleDeg) {
    const rad = (angleDeg - 90) * Math.PI / 180
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) }
  }

  function arcPath(cx, cy, r, startAngle, endAngle) {
    const start = polarToCartesian(cx, cy, r, endAngle)
    const end = polarToCartesian(cx, cy, r, startAngle)
    const large = endAngle - startAngle > 180 ? 1 : 0
    return `M ${start.x} ${start.y} A ${r} ${r} 0 ${large} 0 ${end.x} ${end.y}`
  }

  const fillAngle = 180 + score * 180

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <svg width={220} height={130} viewBox="0 0 220 130">
        <path
          d={arcPath(110, 110, 80, 180, 360)}
          fill="none"
          stroke="#e2e8f0"
          strokeWidth={16}
          strokeLinecap="round"
        />
        {score > 0 && (
          <path
            d={arcPath(110, 110, 80, 180, fillAngle)}
            fill="none"
            stroke={color}
            strokeWidth={16}
            strokeLinecap="round"
          />
        )}
        <text x={110} y={98} textAnchor="middle" fontSize={28} fontWeight={700} fill={color}>
          {Math.round(score * 100)}%
        </text>
        <text x={110} y={116} textAnchor="middle" fontSize={10} fill="#94a3b8">risk score</text>
        <text x={22} y={122} fontSize={10} fill="#94a3b8">Low</text>
        <text x={178} y={122} fontSize={10} fill="#94a3b8">High</text>
      </svg>
      {label && (
        <div style={{ textAlign: 'center', marginTop: 4 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: '#1e293b' }}>{label}</div>
          {sublabel && <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>{sublabel}</div>}
        </div>
      )}
    </div>
  )
}
