import { useState, useEffect } from 'react'
import RiskGauge from './RiskGauge'
import ShapDrivers from './BarrierPanel'
import RecommendationPanel from './RecommendationPanel'
import MessageModal from './MessageModal'
import patients from '../data/mockData'

// ── Model 2 — Discontinuation Risk (45-day) ───────────────────────────────────
// Features: total_fills, era_duration, prior_gaps, num_switches, early_refill / insurance
function calculateModel2Score(inputs) {
  const fills    = Number(inputs.totalFills) || 10
  const switches = Number(inputs.medicationSwitches) || 0
  const eras     = Number(inputs.totalEras) || 1
  const gap      = Number(inputs.gapDays) || 0

  let score = 0

  // total_fills: fewer fills = higher dropout risk (max 0.28)
  score += Math.max(0, (20 - Math.min(fills, 20)) / 20) * 0.28

  // num_switches: each switch adds risk (max 0.25)
  score += (Math.min(switches, 4) / 4) * 0.25

  // prior_gaps signal from current gap duration (max 0.18)
  if (gap > 60)      score += 0.18
  else if (gap > 30) score += 0.10
  else if (gap > 0)  score += 0.04

  // era_duration: single era patient = early treatment = higher dropout (max 0.15)
  score += Math.max(0, (3 - Math.min(eras, 3)) / 3) * 0.15

  // insurance cost signal (max 0.14)
  if (inputs.insurance === 'Uninsured')  score += 0.14
  else if (inputs.insurance === 'Medicaid')  score += 0.08
  else if (inputs.insurance === 'Medicare') score += 0.04

  return Math.min(score, 1.0)
}

// ── Model 1 — Crisis Risk (180-day) ──────────────────────────────────────────
// Features: gap_days, prior_ed_visit, polypharmacy_count, total_eras, age
function calculateModel1Score(inputs) {
  const gap  = Number(inputs.gapDays) || 0
  const eras = Number(inputs.totalEras) || 1
  const age  = Number(inputs.age) || 40
  const sw   = Number(inputs.medicationSwitches) || 0

  let score = 0

  // gap_days (max 0.32)
  score += Math.min(gap / 120, 1) * 0.32

  // prior_ed_visit (max 0.22)
  if (inputs.priorEDVisit === 'yes') score += 0.22

  // total_eras — more eras = more instability (max 0.14)
  score += Math.min(eras / 5, 1) * 0.14

  // polypharmacy proxy via switches (max 0.12)
  score += (Math.min(sw, 4) / 4) * 0.12

  // age (max 0.10)
  if (age >= 65)      score += 0.10
  else if (age >= 50) score += 0.06
  else if (age < 25)  score += 0.04

  // insurance (max 0.08)
  if (inputs.insurance === 'Uninsured')  score += 0.08
  else if (inputs.insurance === 'Medicaid')  score += 0.05
  else if (inputs.insurance === 'Medicare') score += 0.03

  return Math.min(score, 1.0)
}

// ── SHAP driver derivation ────────────────────────────────────────────────────
function getModel2Drivers(inputs) {
  const fills    = Number(inputs.totalFills) || 10
  const switches = Number(inputs.medicationSwitches) || 0
  const eras     = Number(inputs.totalEras) || 1
  const gap      = Number(inputs.gapDays) || 0
  const switched = switches > 0

  // Order: total_fills → era_duration_days → prior_gaps → switched_med → num_switches
  return [
    {
      feature: 'total_fills',
      value: `${fills} fills`,
      contribution: Math.max(0, (20 - Math.min(fills, 20)) / 20),
      direction: fills < 15 ? 'risk' : 'neutral',
      note: fills < 10 ? 'Very low fill count — patients averaging 46-day cycles have 3× higher dropout rate' : null,
    },
    {
      feature: 'era_duration_days',
      value: `${eras} era${eras !== 1 ? 's' : ''}`,
      contribution: Math.max(0, (3 - Math.min(eras, 3)) / 3),
      direction: eras <= 1 ? 'risk' : 'neutral',
      note: eras <= 1 ? 'Single treatment era — early-stage patients have highest dropout risk' : null,
    },
    {
      feature: 'prior_gaps',
      value: gap > 60 ? 'Significant' : gap > 30 ? 'Present' : 'Minimal',
      contribution: gap > 60 ? 0.9 : gap > 30 ? 0.55 : 0.2,
      direction: gap > 0 ? 'risk' : 'neutral',
      note: null,
    },
    {
      feature: 'switched_med',
      value: switched ? 'Yes' : 'No',
      contribution: switched ? 0.65 : 0.05,
      direction: switched ? 'risk' : 'neutral',
      note: switched ? 'Any prior medication switch is a strong early dropout signal' : null,
    },
    {
      feature: 'num_switches',
      value: `${switches} switch${switches !== 1 ? 'es' : ''}`,
      contribution: Math.min(switches, 4) / 4,
      direction: switches > 0 ? 'risk' : 'neutral',
      note: switches > 1 ? 'Each additional switch adds ~3.6% to dropout probability' : null,
    },
  ]
}

function getModel1Drivers(inputs) {
  const eras = Number(inputs.totalEras) || 1
  const age  = Number(inputs.age) || 40
  const sw   = Number(inputs.medicationSwitches) || 0

  // Order: polypharmacy → total_eras → num_drug_switches → prior_ed_visit → age
  return [
    {
      feature: 'polypharmacy_count',
      value: sw > 2 ? 'High' : sw > 0 ? 'Moderate' : 'Low',
      contribution: Math.min(sw, 4) / 4,
      direction: sw > 1 ? 'risk' : 'neutral',
      note: 'Number of concurrent medication classes; higher count signals more complex illness',
    },
    {
      feature: 'total_eras',
      value: `${eras} era${eras !== 1 ? 's' : ''}`,
      contribution: Math.min(eras / 5, 1),
      direction: eras > 2 ? 'risk' : 'neutral',
      note: null,
    },
    {
      feature: 'num_drug_switches',
      value: `${sw} switch${sw !== 1 ? 'es' : ''}`,
      contribution: Math.min(sw, 4) / 4,
      direction: sw > 0 ? 'risk' : 'neutral',
      note: sw > 1 ? 'Multiple drug switches indicate treatment instability — raises crisis probability' : null,
    },
    {
      feature: 'prior_ed_visit',
      value: inputs.priorEDVisit === 'yes' ? 'Yes' : 'No',
      contribution: inputs.priorEDVisit === 'yes' ? 1.0 : 0.0,
      direction: inputs.priorEDVisit === 'yes' ? 'risk' : 'neutral',
      note: inputs.priorEDVisit === 'yes' ? 'Strongest single predictor of 180-day crisis admission' : null,
    },
    {
      feature: 'age',
      value: `${age} years`,
      contribution: age >= 65 ? 0.7 : age >= 50 ? 0.4 : age < 25 ? 0.3 : 0.15,
      direction: age >= 65 || age < 25 ? 'risk' : 'neutral',
      note: age >= 65 ? 'Older adults face higher crisis risk once a gap opens' : null,
    },
  ]
}

// ── Equity context ────────────────────────────────────────────────────────────
function getEquityContext(inputs) {
  const age = Number(inputs.age) || 40
  const gap = Number(inputs.gapDays) || 0

  const similar = patients.filter(p =>
    p.insurance === inputs.insurance &&
    Math.abs(p.age - age) <= 10 &&
    p.id !== inputs.id
  )

  let similarMedian = 35
  if (similar.length > 0) {
    const gaps = similar.map(p => p.gapDays).sort((a, b) => a - b)
    const mid = Math.floor(gaps.length / 2)
    similarMedian = gaps.length % 2 === 0
      ? Math.round((gaps[mid - 1] + gaps[mid]) / 2)
      : gaps[mid]
  }

  const benchmarks = { Uninsured: 68, Medicaid: 52, Medicare: 38, Private: 24 }
  const nationalBenchmark = benchmarks[inputs.insurance] || 40
  const pct = gap > 0 && similarMedian > 0 ? (gap / similarMedian) * 100 : 100
  const elevated = pct > 120

  const contextNotes = {
    Uninsured: 'Only 34% of fill events in model training came from insured patients — the uninsured bear a disproportionate share of medication gap burden. Cost is the dominant systemic barrier for this group.',
    Medicaid:  'Medicaid prior authorization delays and formulary restrictions are common systemic drivers of gaps. Administrative denials are often reversible with clinical documentation.',
    Medicare:  'Medicare Part D formulary restrictions and the coverage gap (donut hole) disproportionately affect patients on brand-name psychiatric medications.',
    Private:   'Even with private insurance, high copays for brand-name medications and prior auth requirements drive gaps — particularly after medication switches.',
  }

  return {
    similarMedian,
    nationalBenchmark,
    pct,
    elevated,
    n: similar.length,
    contextNote: contextNotes[inputs.insurance] || '',
  }
}

// ── Shared UI helpers ─────────────────────────────────────────────────────────
function FormField({ label, tooltip, children }) {
  const [showTip, setShowTip] = useState(false)
  return (
    <div>
      <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 5 }}>
        {label}
        {tooltip && (
          <span
            onMouseEnter={() => setShowTip(true)}
            onMouseLeave={() => setShowTip(false)}
            style={{
              position: 'relative',
              display: 'inline-flex',
              width: 15, height: 15,
              borderRadius: '50%',
              background: '#94a3b8',
              color: '#fff',
              fontSize: 10,
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'help',
              userSelect: 'none',
            }}>
            ?
            {showTip && (
              <div style={{
                position: 'absolute',
                bottom: 20,
                left: '50%',
                transform: 'translateX(-50%)',
                background: '#1e293b',
                color: '#fff',
                padding: '6px 10px',
                borderRadius: 6,
                fontSize: 11,
                whiteSpace: 'nowrap',
                zIndex: 10,
                pointerEvents: 'none',
                lineHeight: 1.4,
              }}>
                {tooltip}
              </div>
            )}
          </span>
        )}
      </label>
      {children}
    </div>
  )
}

const inputStyle = {
  width: '100%',
  padding: '7px 10px',
  borderRadius: 6,
  border: '1px solid #e2e8f0',
  background: '#f8fafc',
  color: '#1e293b',
  outline: 'none',
}

function ComparisonBar({ label, value, maxValue, color }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <div style={{ width: 160, fontSize: 12, color: '#64748b', flexShrink: 0 }}>{label}</div>
      <div style={{ flex: 1, background: '#f1f5f9', borderRadius: 4, height: 16 }}>
        <div style={{
          width: `${Math.min((value / maxValue) * 100, 100)}%`,
          background: color,
          height: '100%',
          borderRadius: 4,
          transition: 'width 0.4s',
        }} />
      </div>
      <div style={{ width: 40, fontSize: 12, fontWeight: 600, color: '#1e293b', textAlign: 'right', flexShrink: 0 }}>
        {value}d
      </div>
    </div>
  )
}

// Horizontal score bar for Model 2
function ScoreBar({ score, label, sublabel, color }) {
  const bgColor = score > 0.60 ? '#fffbeb' : score > 0.35 ? '#fefce8' : '#f0fdf4'
  const levelLabel = score > 0.60 ? 'High' : score > 0.35 ? 'Moderate' : 'Low'
  const borderColor = score > 0.60 ? '#fde68a' : score > 0.35 ? '#fef08a' : '#bbf7d0'

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 10 }}>
        <div style={{ fontSize: 38, fontWeight: 800, color, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>
          {Math.round(score * 100)}%
        </div>
        <div>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#1e293b' }}>{label}</div>
          {sublabel && <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>{sublabel}</div>}
        </div>
      </div>
      <div style={{ background: '#f1f5f9', borderRadius: 6, height: 14, overflow: 'hidden' }}>
        <div style={{
          width: `${score * 100}%`,
          background: `linear-gradient(to right, ${color}80, ${color})`,
          height: '100%',
          borderRadius: 6,
          transition: 'width 0.5s ease',
        }} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
        <span style={{ fontSize: 11, color: '#94a3b8' }}>0%</span>
        <span style={{
          fontSize: 12,
          fontWeight: 700,
          color,
          background: bgColor,
          border: `1px solid ${borderColor}`,
          padding: '2px 10px',
          borderRadius: 4,
        }}>
          {levelLabel} Discontinuation Risk
        </span>
        <span style={{ fontSize: 11, color: '#94a3b8' }}>100%</span>
      </div>
    </div>
  )
}

// ── Main component ────────────────────────────────────────────────────────────
export default function PatientTool({ patient, onBack }) {
  const defaultInputs = {
    gapDays:            patient?.gapDays ?? '',
    medicationSwitches: patient?.medicationSwitches ?? 0,
    priorEDVisit:       patient?.priorEDVisit ? 'yes' : 'no',
    age:                patient?.age ?? '',
    sex:                patient?.sex ?? 'Male',
    insurance:          patient?.insurance ?? 'Medicaid',
    adiScore:           patient?.adiScore ?? '',
    ruralUrban:         patient?.ruralUrban ?? 'Urban',
    totalFills:         patient?.totalFills ?? '',
    totalEras:          patient?.totalEras ?? '',
    priorGaps:          patient?.priorGaps ?? 0,
    medicationClass:    patient?.medicationClass ?? '',
    id:                 patient?.id ?? null,
  }

  const [inputs, setInputs]               = useState(defaultInputs)
  const [analyzed, setAnalyzed]           = useState(false)
  const [analysisInputs, setAnalysisInputs] = useState(null)
  const [showMessage, setShowMessage]     = useState(false)

  useEffect(() => {
    setInputs({
      gapDays:            patient?.gapDays ?? '',
      medicationSwitches: patient?.medicationSwitches ?? 0,
      priorEDVisit:       patient?.priorEDVisit ? 'yes' : 'no',
      age:                patient?.age ?? '',
      sex:                patient?.sex ?? 'Male',
      insurance:          patient?.insurance ?? 'Medicaid',
      ruralUrban:         patient?.ruralUrban ?? 'Urban',
      totalFills:         patient?.totalFills ?? '',
      totalEras:          patient?.totalEras ?? '',
      priorGaps:          patient?.priorGaps ?? 0,
      medicationClass:    patient?.medicationClass ?? '',
      id:                 patient?.id ?? null,
    })
    setAnalyzed(false)
    setAnalysisInputs(null)
  }, [patient])

  function handleChange(field, value) {
    setInputs(prev => ({ ...prev, [field]: value }))
  }

  function handleAnalyze() {
    setAnalysisInputs({ ...inputs })
    setAnalyzed(true)
  }

  const model2Score  = analyzed && analysisInputs ? calculateModel2Score(analysisInputs) : null
  const model1Score  = analyzed && analysisInputs ? calculateModel1Score(analysisInputs) : null
  const model1Level  = model1Score === null ? null : model1Score > 0.65 ? 'High' : model1Score > 0.35 ? 'Medium' : 'Low'
  const model1Colors = { High: '#dc2626', Medium: '#d97706', Low: '#16a34a' }

  const m2Drivers = analyzed && analysisInputs ? getModel2Drivers(analysisInputs) : null
  const m1Drivers = analyzed && analysisInputs ? getModel1Drivers(analysisInputs) : null
  const equity    = analyzed && analysisInputs ? getEquityContext(analysisInputs) : null

  const canAnalyze = inputs.gapDays !== '' && inputs.age !== ''

  return (
    <div style={{ maxWidth: 1320, margin: '0 auto', padding: '24px 24px 48px' }}>
      {/* Back link */}
      <button
        onClick={onBack}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          background: 'none',
          border: 'none',
          color: '#2563eb',
          fontSize: 13,
          fontWeight: 500,
          padding: 0,
          marginBottom: 20,
          cursor: 'pointer',
        }}>
        ← Back to Dashboard
      </button>

      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: 20, fontWeight: 700, color: '#1e293b', marginBottom: 4 }}>
          Patient Tool
          {patient && (
            <span style={{ fontSize: 14, fontWeight: 400, color: '#64748b', marginLeft: 10 }}>
              — {patient.id}
            </span>
          )}
        </h1>
        <p style={{ fontSize: 13, color: '#64748b' }}>
          Enter patient data to run Model 2 (discontinuation risk) and Model 1 (180-day crisis risk).
        </p>
      </div>

      <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start' }}>

        {/* ── Left column: input form ───────────────────────────────────────── */}
        <div style={{ width: 380, flexShrink: 0 }}>
          <div style={{
            background: '#fff',
            borderRadius: 10,
            border: '1px solid #e2e8f0',
            boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
            padding: 24,
          }}>
            <h2 style={{ fontSize: 15, fontWeight: 700, color: '#1e293b', marginBottom: 20 }}>
              Patient Profile
            </h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

              {/* Gap Duration */}
              <FormField label="Gap Duration (days)">
                <input
                  type="number" min={0} max={365}
                  value={inputs.gapDays}
                  onChange={e => handleChange('gapDays', e.target.value)}
                  placeholder="e.g. 45"
                  style={inputStyle}
                />
              </FormField>

              {/* Total Prior Fills */}
              <FormField
                label="Total Prior Fills"
                tooltip="Total number of prescription fill events on record — maps to total_fills in Model 2">
                <input
                  type="number" min={0} max={200}
                  value={inputs.totalFills}
                  onChange={e => handleChange('totalFills', e.target.value)}
                  placeholder="e.g. 12"
                  style={inputStyle}
                />
              </FormField>

              {/* Total Treatment Eras */}
              <FormField
                label="Total Treatment Eras"
                tooltip="Number of distinct treatment episodes (starts/restarts) — maps to total_eras in Model 1">
                <input
                  type="number" min={1} max={10}
                  value={inputs.totalEras}
                  onChange={e => handleChange('totalEras', e.target.value)}
                  placeholder="e.g. 2"
                  style={inputStyle}
                />
              </FormField>

              {/* Med Switches (past year) */}
              <FormField label="Med Switches (past year)">
                <select
                  value={inputs.medicationSwitches}
                  onChange={e => handleChange('medicationSwitches', e.target.value)}
                  style={inputStyle}>
                  {[0, 1, 2, 3, 4].map(n => <option key={n} value={n}>{n}</option>)}
                </select>
              </FormField>

              {/* Prior ED Visit */}
              <FormField label="Prior ED Visit (psychiatric)">
                <div style={{ display: 'flex', gap: 20, marginTop: 2 }}>
                  {['yes', 'no'].map(val => (
                    <label key={val} style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 13 }}>
                      <input
                        type="radio" name="priorEDVisit" value={val}
                        checked={inputs.priorEDVisit === val}
                        onChange={() => handleChange('priorEDVisit', val)}
                        style={{ accentColor: '#2563eb' }}
                      />
                      {val === 'yes' ? 'Yes' : 'No'}
                    </label>
                  ))}
                </div>
              </FormField>

              {/* Age + Sex */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <FormField label="Age">
                  <input
                    type="number" min={18} max={100}
                    value={inputs.age}
                    onChange={e => handleChange('age', e.target.value)}
                    placeholder="e.g. 34"
                    style={inputStyle}
                  />
                </FormField>
                <FormField label="Sex">
                  <select value={inputs.sex} onChange={e => handleChange('sex', e.target.value)} style={inputStyle}>
                    <option>Male</option>
                    <option>Female</option>
                    <option>Non-binary</option>
                  </select>
                </FormField>
              </div>

              {/* Insurance */}
              <FormField label="Insurance">
                <select value={inputs.insurance} onChange={e => handleChange('insurance', e.target.value)} style={inputStyle}>
                  <option>Uninsured</option>
                  <option>Medicaid</option>
                  <option>Medicare</option>
                  <option>Private</option>
                </select>
              </FormField>

              {/* Medication Class */}
              <FormField label="Medication Class">
                <select value={inputs.medicationClass} onChange={e => handleChange('medicationClass', e.target.value)} style={inputStyle}>
                  <option value="">— Select —</option>
                  <option>Antipsychotic</option>
                  <option>Antidepressant</option>
                  <option>Mood Stabilizer</option>
                  <option>Anxiolytic</option>
                </select>
              </FormField>

            </div>

            {/* Analyze button */}
            <button
              onClick={handleAnalyze}
              disabled={!canAnalyze}
              style={{
                width: '100%',
                marginTop: 24,
                padding: '11px 0',
                borderRadius: 8,
                border: 'none',
                background: canAnalyze ? '#2563eb' : '#94a3b8',
                color: '#fff',
                fontWeight: 700,
                fontSize: 14,
                cursor: canAnalyze ? 'pointer' : 'not-allowed',
                transition: 'background 0.15s',
              }}>
              Run Models
            </button>
            {!canAnalyze && (
              <p style={{ fontSize: 11, color: '#94a3b8', textAlign: 'center', marginTop: 8 }}>
                Fill in Gap Duration and Age to continue
              </p>
            )}
          </div>
        </div>

        {/* ── Right column: output sections ────────────────────────────────── */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 20 }}>
          {!analyzed ? (
            <div style={{
              background: '#fff',
              borderRadius: 10,
              border: '1px solid #e2e8f0',
              padding: '60px 40px',
              textAlign: 'center',
              color: '#94a3b8',
            }}>
              <div style={{ fontSize: 40, marginBottom: 16 }}>🩺</div>
              <p style={{ fontSize: 15, fontWeight: 500, marginBottom: 8, color: '#64748b' }}>No analysis yet</p>
              <p style={{ fontSize: 13 }}>
                Fill in the patient profile and click "Run Models" to score discontinuation and crisis risk.
              </p>
            </div>
          ) : (
            <>
              {/* ── Model 2 — Discontinuation Risk ─────────────────────────── */}
              <div style={{
                background: '#fff',
                borderRadius: 10,
                border: '1px solid #fde68a',
                boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
                padding: 24,
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                  <h3 style={{ fontSize: 15, fontWeight: 700, color: '#1e293b' }}>
                    Model 2 — Discontinuation Risk
                  </h3>
                  <span style={{
                    fontSize: 11,
                    fontWeight: 600,
                    color: '#d97706',
                    background: '#fffbeb',
                    border: '1px solid #fde68a',
                    padding: '2px 7px',
                    borderRadius: 4,
                  }}>
                    Fires first
                  </span>
                </div>
                <p style={{ fontSize: 12, color: '#94a3b8', marginBottom: 20 }}>
                  Probability patient will stop refilling within 45 days
                </p>

                <div style={{ display: 'flex', gap: 40, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                  <div style={{ flex: 1, minWidth: 220 }}>
                    <ScoreBar
                      score={model2Score}
                      label="Will stop refilling within 45 days"
                      sublabel={`Driven by treatment history signals`}
                      color="#d97706"
                    />
                  </div>
                  <div style={{ flex: 1, minWidth: 220 }}>
                    <ShapDrivers
                      drivers={m2Drivers}
                      modelColor="#d97706"
                      groupLabel="Treatment history signals"
                    />
                  </div>
                </div>
              </div>

              {/* ── Model 1 — Crisis Risk (180-day) ────────────────────────── */}
              <div style={{
                background: '#fff',
                borderRadius: 10,
                border: '1px solid #fecaca',
                boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
                padding: 24,
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                  <h3 style={{ fontSize: 15, fontWeight: 700, color: '#1e293b' }}>
                    Model 1 — Crisis Risk (180-day window)
                  </h3>
                  <span style={{
                    fontSize: 11,
                    fontWeight: 600,
                    color: '#dc2626',
                    background: '#fef2f2',
                    border: '1px solid #fecaca',
                    padding: '2px 7px',
                    borderRadius: 4,
                  }}>
                    After gap opens
                  </span>
                </div>
                <p style={{ fontSize: 12, color: '#94a3b8', marginBottom: 20 }}>
                  BH crisis risk within 180 days — ED visit or inpatient admission
                </p>

                <div style={{ display: 'flex', gap: 40, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    <RiskGauge
                      score={model1Score}
                      label="BH crisis risk within 180 days"
                      sublabel="ED visit or inpatient admission"
                    />
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
                      <span style={{
                        fontSize: 12,
                        fontWeight: 700,
                        padding: '3px 10px',
                        borderRadius: 4,
                        background: model1Score > 0.65 ? '#fef2f2' : model1Score > 0.35 ? '#fffbeb' : '#f0fdf4',
                        color: model1Colors[model1Level],
                        border: `1px solid ${model1Score > 0.65 ? '#fecaca' : model1Score > 0.35 ? '#fde68a' : '#bbf7d0'}`,
                      }}>
                        {model1Level} Crisis Risk
                      </span>
                    </div>
                  </div>

                  <div style={{ flex: 1, minWidth: 200 }}>
                    <ShapDrivers
                      drivers={m1Drivers}
                      modelColor="#dc2626"
                      groupLabel="Clinical & utilization signals"
                    />
                  </div>
                </div>
              </div>

              {/* ── Message Patient ─────────────────────────────────────────── */}
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  onClick={() => setShowMessage(true)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 7,
                    padding: '9px 20px',
                    borderRadius: 8,
                    border: '1px solid #bbf7d0',
                    background: '#f0fdf4',
                    color: '#16a34a',
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: 'pointer',
                  }}>
                  ✉ Message Patient
                </button>
              </div>

              {/* ── Recommended Actions ─────────────────────────────────────── */}
              <div style={{
                background: '#fff',
                borderRadius: 10,
                border: '1px solid #e2e8f0',
                boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
                padding: 24,
              }}>
                <RecommendationPanel
                  inputs={{
                    ...analysisInputs,
                    model1Score,
                    model2Score,
                  }}
                />
              </div>

              {/* ── Equity Context ──────────────────────────────────────────── */}
              <div style={{
                background: '#fff',
                borderRadius: 10,
                border: '1px solid #e2e8f0',
                boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
                padding: 24,
              }}>
                <h3 style={{ fontSize: 15, fontWeight: 700, color: '#1e293b', marginBottom: 4 }}>
                  Equity Context
                </h3>
                <p style={{ fontSize: 12, color: '#94a3b8', marginBottom: 20 }}>
                  Comparing this patient's gap against similar patients and national benchmarks
                </p>

                {equity && (
                  <>
                    <p style={{ fontSize: 13, color: '#475569', marginBottom: 12, lineHeight: 1.6 }}>
                      This patient's gap is <strong style={{ color: '#1e293b' }}>{analysisInputs.gapDays} days</strong>.
                      Patients with similar profiles (age ±10, {analysisInputs.insurance}) have a median gap of{' '}
                      <strong style={{ color: '#1e293b' }}>{equity.similarMedian} days</strong>
                      {equity.n > 0 ? ` (n=${equity.n})` : ' (estimated)'}.
                    </p>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
                      {(() => {
                        const maxVal = Math.max(Number(analysisInputs.gapDays), equity.similarMedian, 1)
                        return (
                          <>
                            <ComparisonBar label="This patient" value={Number(analysisInputs.gapDays)} maxValue={maxVal} color="#2563eb" />
                            <ComparisonBar label={`Similar patients (median${equity.n > 0 ? `, n=${equity.n}` : ''})`} value={equity.similarMedian} maxValue={maxVal} color="#94a3b8" />
                          </>
                        )
                      })()}
                    </div>

                    <div style={{
                      padding: '10px 14px',
                      background: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      borderRadius: 8,
                      fontSize: 12,
                      color: '#64748b',
                      lineHeight: 1.6,
                    }}>
                      <strong style={{ color: '#475569' }}>Systemic context:</strong> {equity.contextNote}
                    </div>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {showMessage && analysisInputs && (
        <MessageModal
          patient={{
            id:              analysisInputs.id,
            medicationClass: analysisInputs.medicationClass,
            insurance:       analysisInputs.insurance,
            gapDays:         Number(analysisInputs.gapDays),
            model1Score:     model1Score,
            model2Score:     model2Score,
            priorEDVisit:    analysisInputs.priorEDVisit === 'yes',
            topSignal:       patient?.topSignal ?? null,
          }}
          onClose={() => setShowMessage(false)}
        />
      )}
    </div>
  )
}
