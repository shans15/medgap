// ShapDrivers — replaces the old BarrierPanel
// Shows SHAP-style feature contribution breakdown for a given model

export default function ShapDrivers({ drivers, modelColor, groupLabel }) {
  const maxContrib = Math.max(...drivers.map(d => d.contribution), 0.01)

  return (
    <div>
      {groupLabel && (
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          fontSize: 11,
          fontWeight: 600,
          color: modelColor,
          background: modelColor + '18',
          border: `1px solid ${modelColor}33`,
          padding: '2px 8px',
          borderRadius: 4,
          marginBottom: 16,
          letterSpacing: '0.4px',
          textTransform: 'uppercase',
        }}>
          {groupLabel}
        </div>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {drivers.map(driver => (
          <div key={driver.feature}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 5 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{
                  fontSize: 11,
                  fontFamily: 'monospace',
                  background: '#f1f5f9',
                  padding: '1px 6px',
                  borderRadius: 3,
                  color: '#475569',
                  border: '1px solid #e2e8f0',
                  whiteSpace: 'nowrap',
                }}>
                  {driver.feature}
                </span>
                <span style={{ fontSize: 12, color: '#64748b' }}>{driver.value}</span>
              </div>
              <span style={{
                fontSize: 12,
                fontWeight: 700,
                color: driver.direction === 'risk' ? modelColor : '#94a3b8',
                minWidth: 36,
                textAlign: 'right',
              }}>
                {driver.direction === 'risk' ? '↑' : '—'} {Math.round(driver.contribution * 100)}%
              </span>
            </div>
            <div style={{ background: '#f1f5f9', borderRadius: 3, height: 7, overflow: 'hidden' }}>
              <div style={{
                width: `${(driver.contribution / maxContrib) * 100}%`,
                background: driver.direction === 'risk' ? modelColor : '#cbd5e1',
                height: '100%',
                borderRadius: 3,
                opacity: driver.direction === 'risk' ? 0.85 : 0.4,
                transition: 'width 0.45s ease',
              }} />
            </div>
            {driver.note && (
              <p style={{ fontSize: 11, color: '#94a3b8', marginTop: 4, lineHeight: 1.45 }}>
                {driver.note}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
