import { useState } from 'react'
import Dashboard from './components/Dashboard'
import PatientTool from './components/PatientTool'

export default function App() {
  const [page, setPage] = useState('dashboard')
  const [selectedPatient, setSelectedPatient] = useState(null)

  function openPatient(patient) {
    setSelectedPatient(patient)
    setPage('patient-tool')
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f1f5f9' }}>
      {/* Top nav */}
      <nav style={{
        background: '#fff',
        borderBottom: '1px solid #e2e8f0',
        padding: '0 24px',
        display: 'flex',
        alignItems: 'center',
        gap: 32,
        height: 56
      }}>
        <span style={{ fontWeight: 700, fontSize: 16, color: '#2563eb', letterSpacing: '-0.3px' }}>
          MedGap
        </span>
        <span style={{ color: '#94a3b8', fontSize: 13 }}>Psychiatric Medication Gap Monitor</span>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 4 }}>
          {['dashboard', 'patient-tool'].map(p => (
            <button key={p}
              onClick={() => { setPage(p); if (p === 'patient-tool') setSelectedPatient(null) }}
              style={{
                padding: '6px 14px',
                borderRadius: 6,
                border: 'none',
                background: page === p ? '#eff6ff' : 'transparent',
                color: page === p ? '#2563eb' : '#64748b',
                fontWeight: page === p ? 600 : 400
              }}>
              {p === 'dashboard' ? 'Prescriber Dashboard' : 'Patient Tool'}
            </button>
          ))}
        </div>
      </nav>

      {/* Page content */}
      {page === 'dashboard'
        ? <Dashboard onSelectPatient={openPatient} />
        : <PatientTool patient={selectedPatient} onBack={() => setPage('dashboard')} />
      }
    </div>
  )
}
