# Data Notes

## Source

Models trained on the NIH All of Us Researcher Workbench.
Dataset: `drug_exposure`, `person`, `visit_occurrence`, `observation`, SDOH tables.
Training samples: ~740,000 patient medication eras.

## Access

The All of Us dataset requires approved researcher access through:
https://www.researchallofus.org/

This repository contains NO real patient data. The dashboard runs entirely on synthetic
mock data (`src/data/mockData.js`) that mirrors the statistical distributions of the
training data.

## Feature Engineering

Medication eras were constructed by grouping drug exposures by patient and drug class,
with a >45 day gap threshold defining a new era.

Key derived features:

| Feature | Description |
|---------|-------------|
| `gap_days` | Days between last fill end date and next fill start |
| `treatment_eras` | Count of distinct medication eras per patient |
| `num_switches` | Count of drug class changes within a therapeutic category |
| `polypharmacy_count` | Count of concurrent drug classes at any point |
| `prior_ER_12mo` | Binary flag — ED visit in prior 12 months |
| `era_duration_days` | Duration of current treatment era in days |
| `total_fills` | Total prescription fill events on record |
| `days_supply_variability` | Std dev of days supply across fills |
| `avg_duration_days` | Average days between fills |
| `time_since_first_antidepressant` | Days since first fill in drug class |
