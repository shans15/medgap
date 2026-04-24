import { useState, useEffect } from 'react'

// ── Message generation ────────────────────────────────────────────────────────
export function generateOutreachMessage({ medicationClass, insurance, gapDays, model1Score, model2Score, priorEDVisit }) {
  const highCrisis = model1Score > 0.60
  const highStop   = model2Score > 0.60
  const med        = (medicationClass || 'psychiatric medication').toLowerCase()

  let lines = []

  // Opening
  lines.push(`Hi,`)
  lines.push(``)
  lines.push(`This is a message from your care team. We noticed you may have a gap of ${gapDays} days in your ${med} prescription, and we want to make sure you have uninterrupted access to your medication.`)

  // Insurance-specific action
  lines.push(``)
  if (insurance === 'Uninsured') {
    lines.push(`We can connect you with a Patient Assistance Program that may cover 100% of your medication cost — no charge to you. Many patients qualify regardless of income. Please call us so we can get this set up right away.`)
  } else if (insurance === 'Medicaid') {
    lines.push(`If your prescription has been delayed due to a prior authorization or insurance issue, our care coordinator can help appeal it quickly. We often resolve these same-day with the right documentation in place.`)
  } else if (insurance === 'Medicare') {
    lines.push(`If cost is a concern with your Part D plan, we can review your coverage and explore lower-cost or generic alternatives. We can also submit a tier exception request on your behalf.`)
  } else {
    lines.push(`If a prior authorization or cost issue is causing the delay, please let us know — we can work directly with your insurance to resolve it, often within 24–48 hours.`)
  }

  // Crisis history context
  if (highCrisis || priorEDVisit) {
    lines.push(``)
    lines.push(`Given your history, staying consistent with your medication is especially important for your wellbeing. We want to make sure you have the support you need before this gap goes any further.`)
  }

  // 90-day supply nudge for high dropout risk
  if (highStop) {
    lines.push(``)
    lines.push(`We'd also like to talk about switching you to a 90-day supply — this eliminates monthly refill trips and is often fully covered. It's a simple change that makes a big difference in staying on track.`)
  }

  // CTA
  lines.push(``)
  if (highCrisis || highStop) {
    lines.push(`Please call us today or reply to this message. We have same-day availability and want to hear from you.`)
  } else {
    lines.push(`Please reply or call us at your convenience. We're happy to help sort this out quickly.`)
  }
  lines.push(``)
  lines.push(`— Your care team`)

  return lines.join('\n')
}

// ── Modal component ───────────────────────────────────────────────────────────
export default function MessageModal({ patient, onClose }) {
  const initialText = generateOutreachMessage(patient)
  const [text, setText]         = useState(initialText)
  const [channel, setChannel]   = useState('SMS')
  const [sendState, setSendState] = useState('idle') // idle | sending | sent

  // Regenerate message if patient changes
  useEffect(() => {
    setText(generateOutreachMessage(patient))
    setSendState('idle')
  }, [patient?.id])

  function handleSend() {
    setSendState('sending')
    // Copy to clipboard
    navigator.clipboard?.writeText(text).catch(() => {})
    setTimeout(() => {
      setSendState('sent')
      setTimeout(() => onClose(), 1800)
    }, 1000)
  }

  const m1Pct = Math.round((patient.model1Score ?? 0) * 100)
  const m2Pct = Math.round((patient.model2Score ?? 0) * 100)

  const scoreColor = (s) => s > 0.60 ? '#dc2626' : s > 0.35 ? '#d97706' : '#16a34a'
  const scoreBg    = (s) => s > 0.60 ? '#fef2f2' : s > 0.35 ? '#fffbeb' : '#f0fdf4'
  const scoreBd    = (s) => s > 0.60 ? '#fecaca' : s > 0.35 ? '#fde68a' : '#bbf7d0'

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position: 'fixed', inset: 0,
          background: 'rgba(15, 23, 42, 0.45)',
          zIndex: 100,
          backdropFilter: 'blur(2px)',
        }}
      />

      {/* Modal card */}
      <div style={{
        position: 'fixed',
        top: '50%', left: '50%',
        transform: 'translate(-50%, -50%)',
        zIndex: 101,
        width: 600,
        maxWidth: 'calc(100vw - 32px)',
        background: '#fff',
        borderRadius: 12,
        boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
        display: 'flex',
        flexDirection: 'column',
        maxHeight: 'calc(100vh - 64px)',
        overflow: 'hidden',
      }}>

        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '18px 24px',
          borderBottom: '1px solid #e2e8f0',
          flexShrink: 0,
        }}>
          <div>
            <div style={{ fontSize: 16, fontWeight: 700, color: '#1e293b' }}>
              Message Patient
              {patient.id && (
                <span style={{ fontSize: 13, fontWeight: 400, color: '#64748b', marginLeft: 8 }}>
                  — {patient.id}
                </span>
              )}
            </div>
            <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>
              {patient.medicationClass} · {patient.gapDays}d gap · {patient.insurance}
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              width: 30, height: 30,
              borderRadius: '50%',
              border: '1px solid #e2e8f0',
              background: '#f8fafc',
              color: '#64748b',
              fontSize: 16,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0,
            }}>
            ×
          </button>
        </div>

        {/* Risk context strip */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 10,
          padding: '10px 24px',
          background: '#f8fafc',
          borderBottom: '1px solid #e2e8f0',
          flexWrap: 'wrap',
          flexShrink: 0,
        }}>
          <span style={{ fontSize: 11, color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.4px' }}>
            Risk context:
          </span>
          <span style={{
            fontSize: 12, fontWeight: 700,
            padding: '2px 8px', borderRadius: 4,
            background: scoreBg(patient.model2Score),
            color: scoreColor(patient.model2Score),
            border: `1px solid ${scoreBd(patient.model2Score)}`,
          }}>
            M2 {m2Pct}% — Stop risk
          </span>
          <span style={{
            fontSize: 12, fontWeight: 700,
            padding: '2px 8px', borderRadius: 4,
            background: scoreBg(patient.model1Score),
            color: scoreColor(patient.model1Score),
            border: `1px solid ${scoreBd(patient.model1Score)}`,
          }}>
            M1 {m1Pct}% — Crisis risk
          </span>
          {patient.topSignal && (
            <span style={{ fontSize: 12, color: '#64748b', fontStyle: 'italic' }}>
              · {patient.topSignal}
            </span>
          )}
        </div>

        {/* Channel selector */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8,
          padding: '12px 24px 0',
          flexShrink: 0,
        }}>
          <span style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Send via:</span>
          {['SMS', 'Email', 'In-App'].map(ch => (
            <button
              key={ch}
              onClick={() => setChannel(ch)}
              style={{
                padding: '4px 12px',
                borderRadius: 6,
                border: `1px solid ${channel === ch ? '#2563eb' : '#e2e8f0'}`,
                background: channel === ch ? '#eff6ff' : '#fff',
                color: channel === ch ? '#2563eb' : '#64748b',
                fontWeight: channel === ch ? 600 : 400,
                fontSize: 12,
                cursor: 'pointer',
              }}>
              {ch}
            </button>
          ))}
        </div>

        {/* Message textarea */}
        <div style={{ padding: '12px 24px', flex: 1, overflow: 'auto' }}>
          <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 6 }}>
            Message — edit before sending
          </label>
          <textarea
            value={text}
            onChange={e => setText(e.target.value)}
            rows={13}
            style={{
              width: '100%',
              padding: '12px',
              borderRadius: 8,
              border: '1px solid #e2e8f0',
              background: '#f8fafc',
              color: '#1e293b',
              fontSize: 13,
              lineHeight: 1.65,
              resize: 'vertical',
              outline: 'none',
              fontFamily: 'system-ui, -apple-system, sans-serif',
              boxSizing: 'border-box',
            }}
          />
          <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 4, textAlign: 'right' }}>
            {text.length} characters
          </div>
        </div>

        {/* Footer */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '14px 24px',
          borderTop: '1px solid #e2e8f0',
          flexShrink: 0,
          background: '#fff',
        }}>
          <button
            onClick={() => { navigator.clipboard?.writeText(text); setText(t => t) }}
            style={{
              padding: '8px 16px',
              borderRadius: 7,
              border: '1px solid #e2e8f0',
              background: '#fff',
              color: '#475569',
              fontSize: 13,
              cursor: 'pointer',
            }}>
            Copy to clipboard
          </button>

          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <button
              onClick={onClose}
              style={{
                padding: '8px 16px',
                borderRadius: 7,
                border: '1px solid #e2e8f0',
                background: '#fff',
                color: '#64748b',
                fontSize: 13,
                cursor: 'pointer',
              }}>
              Cancel
            </button>

            <button
              onClick={handleSend}
              disabled={sendState !== 'idle'}
              style={{
                padding: '8px 22px',
                borderRadius: 7,
                border: 'none',
                background: sendState === 'sent' ? '#16a34a' : sendState === 'sending' ? '#94a3b8' : '#2563eb',
                color: '#fff',
                fontWeight: 700,
                fontSize: 13,
                cursor: sendState === 'idle' ? 'pointer' : 'default',
                transition: 'background 0.2s',
                minWidth: 120,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
              }}>
              {sendState === 'sent'
                ? '✓ Sent'
                : sendState === 'sending'
                ? 'Sending…'
                : `Send via ${channel}`}
            </button>
          </div>
        </div>
      </div>
    </>
  )
}
