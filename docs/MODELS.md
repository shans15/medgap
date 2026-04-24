# Model Documentation

## Model 2 — Discontinuation Risk

- **Target:** Medication gap > 45 days within next 45 days
- **Algorithm:** XGBoost
- **Training samples:** ~740,000
- **Features (15 total):** `total_fills`, `gap_days`, `num_switches`,
  `polypharmacy_count`, `age`, `sex`, `insurance`, `treatment_eras`,
  `days_supply_variability`, `avg_duration_days`, `time_since_first_antidepressant`,
  `prior_gaps`, `switched_med`, `era_duration_days`, `drug_class`
- **Train AUC-ROC:** 0.8743
- **Test AUC-ROC:** 0.8713
- **PR AUC:** 0.47 (4.3× baseline of 0.11)
- **Threshold:** High > 0.65 · Medium 0.35–0.65 · Low < 0.35

## Model 1 — Crisis Risk

- **Target:** ED visit within 180 days of medication gap
- **Algorithm:** XGBoost
- **Training samples:** ~740,000
- **Features:** `gap_days`, `prior_ER_12mo`, `drug_class`, `num_switches`,
  `polypharmacy_count`, `total_eras`, `total_fills`, `age`, `sex`, `race`
- **AUC-ROC:** 0.745
- **PR AUC:** 0.123 (3.7× baseline of 0.033)
- **Threshold:** High > 0.65 · Medium 0.35–0.65 · Low < 0.35

## SHAP Analysis

Top features by mean absolute SHAP value — Model 2 (Discontinuation):

1. `total_fills`
2. `era_duration_days`
3. `prior_gaps`
4. `switched_med`
5. `time_since_first_antidepressant`

Top features by mean absolute SHAP value — Model 1 (Crisis):

1. `prior_ER_12mo`
2. `gap_days`
3. `polypharmacy_count`
4. `total_eras`
5. `num_switches`

## Important Note

Recommended actions in the dashboard are rule-based (not ML output) and are labeled
with a disclaimer that clinical judgment supersedes algorithmic suggestions. Score
thresholds are for research and demonstration purposes only.
