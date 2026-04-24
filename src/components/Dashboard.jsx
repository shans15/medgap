import { useState } from 'react'
import patients from '../data/mockData'
import EquityBreakdown from './EquityBreakdown'
import MessageModal from './MessageModal'

const RISK_BADGE = {
  High:   { bg: '#fef2f2', color: '#dc2626', border: '#fecaca' },
  Medium: { bg: '#fffbeb', color: '#d97706', border: '#fde68a' },
  Low:    { bg: '#f0fdf4', color: '#16a34a', border: '#bbf7d0' },
}

function ScorePill({ score, threshold = 0.60 }) {
  const pct = Math.round(score * 100)
  const isHigh = score > threshold
  const isMed  = score > 0.35
  const color  = isHigh ? '#dc2626' : isMed ? '#d97706' : '#16a34a'
  const bg     = isHigh ? '#fef2f2' : isMed ? '#fffbeb' : '#f0fdf4'
  const border = isHigh ? '#fecaca' : isMed ? '#fde68a' : '#bbf7d0'
  return (
    <span style={{
      display: 'inline-block',
      padding: '2px 8px',
      borderRadius: 4,
      fontSize: 12,
      fontWeight: 700,
      background: bg,
      color,
      border: `1px solid ${border}`,
      fontVariantNumeric: 'tabular-nums',
    }}>
      {pct}%
    </span>
  )
}

function Badge({ label, style: s }) {
  return (
    <span style={{
      display: 'inline-block',
      padding: '2px 8px',
      borderRadius: 4,
      fontSize: 12,
      fontWeight: 500,
      border: `1px solid ${s.border}`,
      background: s.bg,
      color: s.color,
      whiteSpace: 'nowrap',
    }}>
      {label}
    </span>
  )
}

function FilterSelect({ label, value, onChange, options }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <label style={{ fontSize: 11, fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
        {label}
      </label>
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        style={{
          padding: '6px 10px',
          borderRadius: 6,
          border: '1px solid #e2e8f0',
          background: '#f8fafc',
          color: '#1e293b',
          outline: 'none',
          minWidth: 148,
        }}
      >
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  )
}

export default function Dashboard({ onSelectPatient }) {
  const [filterRisk, setFilterRisk]         = useState('All')
  const [filterPrimaryRisk, setFilterPrimaryRisk] = useState('All')
  const [filterMedClass, setFilterMedClass] = useState('All')
  const [filterInsurance, setFilterInsurance] = useState('All')
  const [hoveredRow, setHoveredRow]         = useState(null)
  const [messagePatient, setMessagePatient] = useState(null)

  const filtered = patients.filter(p => {
    if (filterRisk !== 'All' && p.riskLevel !== filterRisk) return false
    if (filterMedClass !== 'All' && p.medicationClass !== filterMedClass) return false
    if (filterInsurance !== 'All' && p.insurance !== filterInsurance) return false
    if (filterPrimaryRisk === 'Discontinuation Risk' && p.model2Score <= 0.60) return false
    if (filterPrimaryRisk === 'Crisis Risk' && p.model1Score <= 0.60) return false
    return true
  })

  const atRiskStopping   = patients.filter(p => p.model2Score > 0.60).length
  const atRiskCrisis     = patients.filter(p => p.model1Score > 0.60).length
  const avgGap           = Math.round(patients.reduce((s, p) => s + p.gapDays, 0) / patients.length)
  const uninsuredHighRisk = patients.filter(p => p.insurance === 'Uninsured' && p.model1Score > 0.60).length

  return (
    <div style={{ maxWidth: 1320, margin: '0 auto', padding: '24px 24px 48px' }}>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, color: '#1e293b', marginBottom: 4 }}>
          Patient Panel
        </h1>
        <p style={{ fontSize: 14, color: '#64748b' }}>
          Two-model risk scoring across your psychiatric panel. Review discontinuation risk (Model 2) alongside crisis risk (Model 1).
        </p>
      </div>

      {/* Summary stat cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
        {[
          {
            label: 'At Risk of Stopping',
            value: atRiskStopping,
            sub: 'Model 2 score > 60%',
            color: '#d97706',
            bg: '#fffbeb',
            border: '#fde68a',
          },
          {
            label: 'At Risk of Crisis',
            value: atRiskCrisis,
            sub: 'Model 1 score > 60%',
            color: '#dc2626',
            bg: '#fef2f2',
            border: '#fecaca',
          },
          {
            label: 'Avg Gap Duration',
            value: `${avgGap}d`,
            sub: 'Across all 20 patients',
            color: '#2563eb',
            bg: '#eff6ff',
            border: '#bfdbfe',
          },
          {
            label: 'Uninsured High-Risk',
            value: uninsuredHighRisk,
            sub: 'Uninsured + crisis risk >60%',
            color: '#7c3aed',
            bg: '#f5f3ff',
            border: '#ddd6fe',
          },
        ].map(stat => (
          <div key={stat.label} style={{
            background: '#fff',
            borderRadius: 10,
            border: `1px solid ${stat.border}`,
            boxShadow: '0 1px 3px rgba(0,0,0,0.07)',
            padding: '16px 20px',
          }}>
            <div style={{ fontSize: 12, color: '#64748b', marginBottom: 6 }}>{stat.label}</div>
            <div style={{ fontSize: 30, fontWeight: 800, color: stat.color, lineHeight: 1 }}>{stat.value}</div>
            <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 6 }}>{stat.sub}</div>
          </div>
        ))}
      </div>

      {/* Filter bar */}
      <div style={{
        background: '#fff',
        borderRadius: 10,
        border: '1px solid #e2e8f0',
        boxShadow: '0 1px 3px rgba(0,0,0,0.07)',
        padding: '16px 20px',
        marginBottom: 16,
        display: 'flex',
        gap: 20,
        alignItems: 'flex-end',
        flexWrap: 'wrap',
      }}>
        <FilterSelect
          label="Risk Level"
          value={filterRisk}
          onChange={setFilterRisk}
          options={['All', 'High', 'Medium', 'Low']}
        />
        <FilterSelect
          label="Primary Risk"
          value={filterPrimaryRisk}
          onChange={setFilterPrimaryRisk}
          options={['All', 'Discontinuation Risk', 'Crisis Risk']}
        />
        <FilterSelect
          label="Medication Class"
          value={filterMedClass}
          onChange={setFilterMedClass}
          options={['All', 'Antipsychotic', 'Antidepressant', 'Mood Stabilizer', 'Anxiolytic']}
        />
        <FilterSelect
          label="Insurance"
          value={filterInsurance}
          onChange={setFilterInsurance}
          options={['All', 'Uninsured', 'Medicaid', 'Medicare', 'Private']}
        />
        <div style={{ marginLeft: 'auto', alignSelf: 'flex-end' }}>
          <button
            onClick={() => {
              setFilterRisk('All')
              setFilterPrimaryRisk('All')
              setFilterMedClass('All')
              setFilterInsurance('All')
            }}
            style={{
              padding: '6px 12px',
              borderRadius: 6,
              border: '1px solid #e2e8f0',
              background: 'transparent',
              color: '#64748b',
              fontSize: 12,
            }}>
            Clear filters
          </button>
        </div>
      </div>

      {/* Column legend */}
      <div style={{ display: 'flex', gap: 20, marginBottom: 8, paddingLeft: 4 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#64748b' }}>
          <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#d97706', display: 'inline-block' }} />
          Model 2 = Discontinuation risk (45-day)
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#64748b' }}>
          <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#dc2626', display: 'inline-block' }} />
          Model 1 = Crisis risk (180-day)
        </div>
      </div>

      {/* Table card */}
      <div style={{
        background: '#fff',
        borderRadius: 10,
        border: '1px solid #e2e8f0',
        boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
        overflow: 'hidden',
      }}>
        <div style={{
          padding: '10px 20px',
          borderBottom: '1px solid #e2e8f0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <span style={{ fontSize: 13, color: '#64748b' }}>
            Showing <strong style={{ color: '#1e293b' }}>{filtered.length}</strong> of {patients.length} patients
          </span>
          {filtered.length < patients.length && (
            <span style={{ fontSize: 12, color: '#2563eb', background: '#eff6ff', padding: '2px 8px', borderRadius: 4 }}>
              Filters active
            </span>
          )}
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                {[
                  'Patient ID',
                  'Med Class',
                  'Gap',
                  'Discont. Risk (M2)',
                  'Crisis Risk (M1)',
                  'Top Signal',
                  '',
                ].map(col => (
                  <th key={col} style={{
                    padding: '10px 16px',
                    textAlign: 'left',
                    fontSize: 11,
                    fontWeight: 700,
                    color: '#64748b',
                    textTransform: 'uppercase',
                    letterSpacing: '0.4px',
                    whiteSpace: 'nowrap',
                  }}>
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ padding: '40px 20px', textAlign: 'center', color: '#94a3b8', fontSize: 14 }}>
                    No patients match the selected filters.
                  </td>
                </tr>
              ) : filtered.map(patient => (
                <tr
                  key={patient.id}
                  onClick={() => onSelectPatient(patient)}
                  onMouseEnter={() => setHoveredRow(patient.id)}
                  onMouseLeave={() => setHoveredRow(null)}
                  style={{
                    borderBottom: '1px solid #f1f5f9',
                    cursor: 'pointer',
                    background: hoveredRow === patient.id ? '#f0f7ff' : '#fff',
                    transition: 'background 0.12s',
                  }}
                >
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                      <span style={{ fontWeight: 700, color: '#1e293b', fontSize: 13 }}>{patient.id}</span>
                      <Badge label={patient.riskLevel} style={RISK_BADGE[patient.riskLevel]} />
                    </div>
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <span style={{ fontSize: 13, color: '#475569' }}>{patient.medicationClass}</span>
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <span style={{
                      fontSize: 13,
                      fontWeight: 700,
                      color: patient.gapDays > 60 ? '#dc2626' : patient.gapDays > 30 ? '#d97706' : '#16a34a',
                    }}>
                      {patient.gapDays}d
                    </span>
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                      <ScorePill score={patient.model2Score} />
                      <span style={{ fontSize: 10, color: '#94a3b8' }}>Stop within 45d</span>
                    </div>
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                      <ScorePill score={patient.model1Score} />
                      <span style={{ fontSize: 10, color: '#94a3b8' }}>Crisis within 180d</span>
                    </div>
                  </td>
                  <td style={{ padding: '12px 16px', maxWidth: 200 }}>
                    <span style={{
                      fontSize: 12,
                      color: '#475569',
                      fontStyle: 'italic',
                    }}>
                      {patient.topSignal}
                    </span>
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        onClick={e => { e.stopPropagation(); setMessagePatient(patient) }}
                        style={{
                          padding: '5px 11px',
                          borderRadius: 6,
                          border: '1px solid #bbf7d0',
                          background: '#f0fdf4',
                          color: '#16a34a',
                          fontWeight: 600,
                          fontSize: 12,
                          whiteSpace: 'nowrap',
                        }}>
                        Message
                      </button>
                      <button
                        onClick={e => { e.stopPropagation(); onSelectPatient(patient) }}
                        style={{
                          padding: '5px 11px',
                          borderRadius: 6,
                          border: '1px solid #bfdbfe',
                          background: '#eff6ff',
                          color: '#2563eb',
                          fontWeight: 600,
                          fontSize: 12,
                          whiteSpace: 'nowrap',
                        }}>
                        View →
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <EquityBreakdown patients={patients} />

      {messagePatient && (
        <MessageModal
          patient={messagePatient}
          onClose={() => setMessagePatient(null)}
        />
      )}
    </div>
  )
}
