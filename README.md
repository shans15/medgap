# MedGap — Psychiatric Medication Gap Monitor

**1st Place — FAU All of Us Hackathon 2026**

A clinical decision-support tool for prescribers to identify, triage, and act on
psychiatric medication gaps across their patient panel. Two XGBoost models — trained
on ~740,000 patient medication eras from the NIH All of Us Researcher Workbench —
surface discontinuation risk and crisis risk per patient. The React dashboard makes
those predictions actionable: SHAP explanations, equity breakdowns, and auto-drafted
patient outreach messages.

---

## Models at a Glance

| | Model 2 — Discontinuation Risk | Model 1 — Crisis Risk |
|---|---|---|
| **Question** | Will this patient stop refilling? | Will this patient have a BH crisis? |
| **Window** | 45 days | 180 days |
| **AUC-ROC** | 0.8713 | 0.745 |
| **PR AUC** | 0.47 (4.3× baseline) | 0.123 (3.7× baseline) |
| **Algorithm** | XGBoost | XGBoost |

Score thresholds: **High** > 0.65 · **Medium** 0.35–0.65 · **Low** < 0.35

---

## Key Features Engineered

- `gap_days` — days without medication since last fill
- `num_switches` — treatment instability signal
- `prior_ER_12mo` — strongest single predictor for crisis risk
- `polypharmacy_count` — complexity proxy
- `total_fills` — strongest predictor for discontinuation

---

## Prescriber Dashboard

![Dashboard](docs/screenshots/medication_cohort.png)

- Patient panel with dual risk scores across full panel
- Filter by risk level, medication class, insurance type
- One-click drill-down into full patient profile
- SHAP-style feature contribution bars per patient
- Auto-generated outreach message (SMS/Email) tailored to insurance type and gap length
- Equity breakdown: discontinuation rates by race/ethnicity and insurance tier

> Black patients discontinue at 13.3% vs 10.9% for White patients.
> Only 34% of fill events in training data came from insured patients.

**Demo walkthrough:**
[Watch dashboard demo](docs/screenshots/medgap_dashboard_clnician.mov)

---

## SHAP — Global Feature Impact

![SHAP Feature Importance](docs/screenshots/shap_medgap.png)

`total_fills` and `era_duration_days` are the dominant drivers of discontinuation risk.
`prior_ER_12mo` is the top crisis predictor.

---

## Discontinuation vs Crisis Risk

![Discontinuation vs Crisis](docs/screenshots/discontinuation_vs_crsis.png)

---

## Discontinuation by Age

![Discontinuation by Age](docs/screenshots/discontinuaton_age.png)

---

## Tech Stack

| Layer | Choice |
|-------|--------|
| ML Models | XGBoost |
| Explainability | SHAP |
| Data Platform | NIH All of Us (BigQuery) |
| Frontend | React 18 + Vite |
| Charts | Hand-rolled SVG |
| Styling | Inline styles (no CSS framework) |
| Data | Synthetic mock (20 patients) for demo |

---

## Running the Dashboard

```bash
npm install
npm run dev       # localhost:5173
npm run build     # production build → dist/
npm run preview   # preview the build
```

> **Note:** Models were trained on the NIH All of Us Researcher Workbench (restricted
> access). The dashboard runs on synthetic mock data that mirrors real model output
> distributions. No real patient data is used or stored anywhere.

---

## Project Structure

```
medication-gap-tool/
├── README.md
├── .gitignore
├── index.html
├── vite.config.js
├── package.json
├── docs/
│   ├── DATA.md
│   ├── MODELS.md
│   └── screenshots/
│       ├── medication_cohort.png
│       ├── shap_medgap.png
│       ├── discontinuation_vs_crsis.png
│       ├── discontinuaton_age.png
│       └── medgap_dashboard_clnician.mov
└── src/
    ├── main.jsx
    ├── App.jsx                     # Top nav + page routing
    ├── data/
    │   └── mockData.js             # 20 synthetic patients
    └── components/
        ├── Dashboard.jsx           # Panel table, filters, summary cards
        ├── PatientTool.jsx         # Input form, live scoring, equity context
        ├── BarrierPanel.jsx        # SHAP feature contribution bars
        ├── RecommendationPanel.jsx # Rule-based clinical action steps
        ├── EquityBreakdown.jsx     # Race/insurance disparity charts
        ├── RiskGauge.jsx           # SVG semicircle gauge (Model 1)
        └── MessageModal.jsx        # Patient outreach message composer
```

---

## Equity Findings

The model surfaces systemic disparities as actionable signals:

- **Medicaid** patients face PA (prior authorization) delays → flagged in outreach
- **Medicare Part D** patients → surfaced as uninsured high-risk
- **Rural** patients scored by ADI (Area Deprivation Index)

---

## Team

Sarthak Hans · Adriel Marie Abad · Nikki Leali · Joanna Lundy

*Florida Atlantic University — MS AI Program*

---

## Disclaimer

Recommended actions are rule-based and labeled accordingly. Clinical judgment supersedes
algorithmic suggestions. This tool is for research and demonstration purposes only.
