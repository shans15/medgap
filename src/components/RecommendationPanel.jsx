import { useState, useEffect } from 'react'

function getRecommendation(inputs) {
  const fills = Number(inputs.totalFills) || 10
  const switches = Number(inputs.medicationSwitches) || 0
  const gap = Number(inputs.gapDays) || 0
  const priorGaps = Number(inputs.priorGaps) || 0
  const medClass = inputs.medicationClass || ''
  const model1Score = inputs.model1Score || 0
  const model2Score = inputs.model2Score || 0

  let steps = []
  let urgency = 'Low'
  if (model1Score > 0.65 || model2Score > 0.65) urgency = 'High'
  else if (model1Score > 0.35 || model2Score > 0.35) urgency = 'Medium'

  // Rule 1: Low fill count → recommend 90-day supply
  if (fills < 12) {
    steps.push(
      `Consider authorizing a 90-day supply — this patient has only ${fills} total fills on record. Patients averaging 46-day fill cycles have 3× higher dropout rates than those on 90-day schedules. Request extended days supply authorization if insurance allows.`
    )
  }

  // Rule 2: Multiple med switches → call within 48hrs
  if (switches > 1) {
    steps.push(
      `Call patient within 48 hours of any future medication change — each switch in this patient's history adds approximately 3.6% to their dropout probability. With ${switches} prior switches, proactive outreach at transition points is critical to retain engagement.`
    )
  }

  // Rule 3: First-time gap (no prior gaps + gap just opened)
  if (priorGaps === 0 && gap > 0) {
    steps.push(
      `This is a first-time gap with no prior recovery path on record — highest crisis risk profile. Patients without a previous gap have no established re-engagement history. Initiate outreach now; do not wait for patient contact. Every day this gap extends increases 180-day crisis probability.`
    )
  }

  // Rule 4: Mood stabilizer — do not wait
  if (medClass === 'Mood Stabilizer') {
    steps.push(
      `Do not wait for patient-initiated contact — mood stabilizer gaps carry the highest inpatient risk in the panel. Outreach must happen before the gap window closes (typically 14–21 days). Involve care coordinator or ACT team if patient is unreachable by phone within 24 hours.`
    )
  }

  // Rule 5: Insurance-specific bridging action
  if (inputs.insurance === 'Uninsured') {
    steps.push(
      `Enroll in manufacturer Patient Assistance Program (PAP) immediately — most brand psychiatric medications have $0 copay programs for uninsured patients earning under 400% FPL. Generic alternatives (aripiprazole, quetiapine, sertraline) available at $4–$20/month as bridge.`
    )
  } else if (inputs.insurance === 'Medicaid' && gap > 30) {
    steps.push(
      `Initiate Medicaid prior authorization appeal with clinical necessity letter citing ${gap}-day gap and crisis risk score. Many psychiatric medication denials are reversed on first appeal when gap duration and psychiatric instability are documented.`
    )
  } else if (inputs.insurance === 'Medicare' && switches > 0) {
    steps.push(
      `Verify Part D formulary status and submit tier exception request — Medicare formulary restrictions are a common driver of refill abandonment after medication switches. Attach documentation of prior therapeutic failure to support the exception.`
    )
  }

  // Always: Monitoring step
  steps.push(
    `Schedule a structured follow-up within ${urgency === 'High' ? '7' : urgency === 'Medium' ? '14' : '30'} days to confirm prescription was filled and medication restarted. Flag for care coordinator if gap is unresolved after ${urgency === 'High' ? '5' : '10'} days.`
  )

  // Trim to max 4 steps
  steps = steps.slice(0, 4)

  return { steps, urgency }
}

export default function RecommendationPanel({ inputs }) {
  const [loading, setLoading] = useState(true)
  const [recommendation, setRecommendation] = useState(null)
  const [key, setKey] = useState(0)

  useEffect(() => {
    setLoading(true)
    const timer = setTimeout(() => {
      setRecommendation(getRecommendation(inputs))
      setLoading(false)
    }, 600)
    return () => clearTimeout(timer)
  }, [inputs, key])

  const urgencyColors = {
    High:   { bg: '#fef2f2', text: '#dc2626', border: '#fecaca' },
    Medium: { bg: '#fffbeb', text: '#d97706', border: '#fde68a' },
    Low:    { bg: '#f0fdf4', text: '#16a34a', border: '#bbf7d0' },
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
        <h3 style={{ fontSize: 15, fontWeight: 700, color: '#1e293b' }}>Recommended Actions</h3>
        {!loading && recommendation && (
          <button
            onClick={() => setKey(k => k + 1)}
            style={{
              padding: '4px 10px',
              borderRadius: 6,
              border: '1px solid #e2e8f0',
              background: '#fff',
              color: '#64748b',
              fontSize: 12,
            }}>
            ↺ Regenerate
          </button>
        )}
      </div>
      <p style={{ fontSize: 12, color: '#94a3b8', marginBottom: 16 }}>
        Rules derived from model findings — low fills, med switches, first gaps, and medication class signals
      </p>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {[1, 2, 3, 4].map(i => (
            <div key={i} style={{
              height: 52,
              background: 'linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%)',
              backgroundSize: '200% 100%',
              borderRadius: 8,
              animation: 'shimmer 1.4s infinite',
            }} />
          ))}
          <style>{`@keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }`}</style>
        </div>
      ) : recommendation ? (
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <span style={{ fontSize: 12, color: '#64748b' }}>Urgency:</span>
            <span style={{
              fontSize: 12,
              fontWeight: 600,
              padding: '2px 8px',
              borderRadius: 4,
              background: urgencyColors[recommendation.urgency].bg,
              color: urgencyColors[recommendation.urgency].text,
              border: `1px solid ${urgencyColors[recommendation.urgency].border}`,
            }}>
              {recommendation.urgency}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {recommendation.steps.map((step, i) => (
              <div key={i} style={{
                display: 'flex',
                gap: 12,
                padding: '12px 14px',
                background: '#f8fafc',
                borderRadius: 8,
                border: '1px solid #e2e8f0',
              }}>
                <div style={{
                  width: 24, height: 24,
                  borderRadius: '50%',
                  background: '#2563eb',
                  color: '#fff',
                  fontSize: 12,
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  marginTop: 1,
                }}>
                  {i + 1}
                </div>
                <p style={{ fontSize: 13, lineHeight: 1.6, color: '#1e293b' }}>{step}</p>
              </div>
            ))}
          </div>

          <p style={{
            fontSize: 11,
            color: '#94a3b8',
            marginTop: 14,
            padding: '8px 12px',
            background: '#f8fafc',
            borderRadius: 6,
            border: '1px solid #e2e8f0',
            lineHeight: 1.5,
          }}>
            These recommendations are derived from model-identified risk signals and should be reviewed by the treating
            clinician. Clinical judgment supersedes algorithmic suggestions when appropriate.
          </p>
        </div>
      ) : null}
    </div>
  )
}
