// Real discontinuation rates by race from Nikki's model analysis (humanized deck, slide 7)
// Avg gap by insurance derived from mock panel data

function BarChart({ data, valueKey, labelKey, color, suffix, highlightValue }) {
  const max = Math.max(...data.map(d => d[valueKey]), 0.01)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {data.map(item => {
        const isHighest = item[valueKey] === max
        return (
          <div key={item[labelKey]} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 88, fontSize: 12, color: '#64748b', textAlign: 'right', flexShrink: 0 }}>
              {item[labelKey]}
            </div>
            <div style={{ flex: 1, background: '#f1f5f9', borderRadius: 4, height: 20 }}>
              <div style={{
                width: `${(item[valueKey] / max) * 100}%`,
                background: isHighest ? color : color + 'aa',
                height: '100%',
                borderRadius: 4,
                transition: 'width 0.3s',
              }} />
            </div>
            <div style={{
              width: 48,
              fontSize: 12,
              fontWeight: isHighest ? 700 : 500,
              color: isHighest ? color : '#475569',
              flexShrink: 0,
            }}>
              {typeof item[valueKey] === 'number'
                ? suffix === '%'
                  ? item[valueKey].toFixed(1) + '%'
                  : item[valueKey].toFixed(1) + suffix
                : item[valueKey]}
            </div>
          </div>
        )
      })}
    </div>
  )
}

// Real discontinuation rates from model training data (deck slide 7)
const REAL_DISCONTINUATION_RATES = [
  { race: 'Black',        rate: 13.3 },
  { race: 'Asian',        rate: 11.3 },
  { race: 'White',        rate: 10.9 },
  { race: 'Multi-racial', rate: 9.4  },
]

export default function EquityBreakdown({ patients }) {
  // Avg gap by insurance from mock panel
  const insuranceTypes = ['Uninsured', 'Medicaid', 'Medicare', 'Private']
  const avgGapByInsurance = insuranceTypes
    .map(ins => {
      const group = patients.filter(p => p.insurance === ins)
      const avg = group.length > 0 ? group.reduce((s, p) => s + p.gapDays, 0) / group.length : 0
      return { insurance: ins, avgGap: Math.round(avg * 10) / 10 }
    })
    .filter(d => d.avgGap > 0)
    .sort((a, b) => b.avgGap - a.avgGap)

  // High model2 score rate by insurance (discontinuation risk >60%)
  const discRateByInsurance = insuranceTypes.map(ins => {
    const group = patients.filter(p => p.insurance === ins)
    if (group.length === 0) return null
    const highCount = group.filter(p => p.model2Score > 0.60).length
    return { insurance: ins, rate: Math.round((highCount / group.length) * 100) }
  }).filter(Boolean).sort((a, b) => b.rate - a.rate)

  return (
    <div style={{
      background: '#fff',
      borderRadius: 10,
      border: '1px solid #e2e8f0',
      boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
      padding: 24,
      marginTop: 24,
    }}>
      <h2 style={{ fontSize: 16, fontWeight: 700, color: '#1e293b', marginBottom: 4 }}>
        Equity Breakdown
      </h2>
      <p style={{ fontSize: 13, color: '#64748b', marginBottom: 8 }}>
        Discontinuation rates and gap disparities across demographic groups
      </p>

      {/* Key callout: insurance coverage stat */}
      <div style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8,
        padding: '7px 14px',
        background: '#fff7ed',
        border: '1px solid #fed7aa',
        borderRadius: 8,
        marginBottom: 24,
        fontSize: 13,
        color: '#92400e',
      }}>
        <span style={{ fontSize: 16 }}>⚠</span>
        <span>
          <strong>Only 34%</strong> of fill events in this model's training data came from insured patients —
          the majority of medication gap burden is borne by the uninsured population.
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 40 }}>

        {/* Left: Real discontinuation rates by race */}
        <div>
          <h3 style={{ fontSize: 13, fontWeight: 700, color: '#1e293b', marginBottom: 4 }}>
            Discontinuation Rate by Race/Ethnicity
          </h3>
          <p style={{ fontSize: 12, color: '#94a3b8', marginBottom: 16 }}>
            From model training data — % of patients who discontinued within study window
          </p>
          <BarChart
            data={REAL_DISCONTINUATION_RATES}
            valueKey="rate"
            labelKey="race"
            color="#7c3aed"
            suffix="%"
          />
          <p style={{ fontSize: 11, color: '#94a3b8', marginTop: 12, lineHeight: 1.5 }}>
            Source: Nikki's model analysis. Black patients discontinue at 13.3% — 22% higher than White patients (10.9%) and 41% higher than Multi-racial patients (9.4%).
          </p>
        </div>

        {/* Right: Panel data */}
        <div>
          <h3 style={{ fontSize: 13, fontWeight: 700, color: '#1e293b', marginBottom: 4 }}>
            Avg Gap Duration by Insurance
          </h3>
          <p style={{ fontSize: 12, color: '#94a3b8', marginBottom: 16 }}>
            Days without refill — from current patient panel
          </p>
          <BarChart
            data={avgGapByInsurance}
            valueKey="avgGap"
            labelKey="insurance"
            color="#2563eb"
            suffix=" d"
          />

          <div style={{ marginTop: 24 }}>
            <h3 style={{ fontSize: 13, fontWeight: 700, color: '#1e293b', marginBottom: 4 }}>
              High Discontinuation Risk by Insurance
            </h3>
            <p style={{ fontSize: 12, color: '#94a3b8', marginBottom: 16 }}>
              % of patients with Model 2 score &gt;60% — from current panel
            </p>
            <BarChart
              data={discRateByInsurance}
              valueKey="rate"
              labelKey="insurance"
              color="#ea580c"
              suffix="%"
            />
          </div>
        </div>

      </div>
    </div>
  )
}
