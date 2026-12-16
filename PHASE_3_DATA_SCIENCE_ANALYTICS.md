# Phase 3: Registrant Data Science, Forecasting & Anomaly Detection

## Goal
Turn live registration and queue records into actionable data science insights and automated payment/identity risk scoring inside the Admin Panel.

## Changes Implemented
1. **Analytics & Anomaly Engine (`src/lib/analyticsEngine.ts`)**
   - **Fraud / Anomaly Scoring (`scoreRegistrationAnomalies`)**:
     - Scores each registration (`0–100`, `low` / `medium` / `high`) using deterministic signals:
       - Duplicate UTR across active paid registrations (`+55`)
       - Missing UTR (`+35`) or suspicious/malformed UTR pattern (`+30`)
       - Email roll number mismatch vs. `regNumber` (`+30`)
       - Shared 10-digit phone number across active registrations (`+20`)
       - Submission bursts within a 5-minute window (`+20`)
   - **Cohort & Funnel Analytics (`computeRegistrantAnalytics`)**:
     - Computes active seats, conversion funnel (`confirmed`, `pending_verification`, `on_hold`, `cancelled`/`rejected`), check-in rate %, and breakdowns by **Branch**, **Year/Semester**, and **Residence Type**.
   - **OLS Linear Regression Sellout Forecasting**:
     - Aggregates active registrations into hourly buckets and fits Ordinary Least Squares (OLS) linear regression on cumulative registrations to compute `velocityPerHour` (slope), `rSquared`, and `estimatedHoursToSellout`.

2. **Data & Risk Analytics Tab (`src/components/admin/AnalyticsAdminTab.tsx`, `src/components/ManagementPanel.tsx`)**
   - Added the **Data & Risk Analytics** tab to `ManagementPanel` with KPI cards, hourly velocity bar chart, residence/funnel breakdown, branch & year cohort distributions, and an **Anomaly & Payment Risk Queue** table.

3. **Inline Risk Badges (`src/components/admin/RegistrationsAdminTab.tsx`)**
   - Surfaces `Risk <score>: medium|high` badges directly on flagged registration rows with hover tooltips explaining the triggered signals.

4. **Unit Tests (`tests/analyticsEngine.test.ts`)**
   - Verifies duplicate UTR detection, email/regNumber mismatch scoring, cohort aggregation, and OLS sellout forecasting.
