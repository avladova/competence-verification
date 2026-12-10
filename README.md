# Competence Verification Simulator

Interactive scientific model and calculation explorer for *"From Claimed to Demonstrated Competence: A Digital-Trace Verification Model for AI-Era Recruitment"* and its peer-review extensions.

## Features

- **Scenario 1 (Tables 4–5)**: Keyword vs. evidence-based ranking divergence (`A`, `B`, `C`), including normalized verification priorities `v_ck` and deficit-weighted affinity `Π(c)`.
- **Scenario 2 (Table 6)**: Boundary condition where claims match evidence (`D`, `E`, `F`).
- **Intermediate Variants**:
  - Mixed applicant pool (partial T1 artifacts, modest understating candidate, overstating candidate).
  - Exponential evidence recency decay `ρ(e) = 2^(-t_e / h_k)` (Reviewer Remark 8).
  - Independent-source triangulation/corroboration with cap `τ(T2)` (Reviewer Remark 7).
  - Attested level `λ_k(e)` separation from claimed level `a_ck` (Reviewer Remark 6).
- **Team Aggregation & FTE Capacity (Remarks 9 & 10, Table 3A)**: Compare `max` (best employee), intermediate `L_q`-norm (`q ∈ [1, 10]`), `Noisy-OR`, and `Capped sum`, plus FTE capacity overload `(g_k, h_k)`.
- **Sensitivity Analysis (Remark 11, Table 7)**: Live weight-grid scan and seeded Monte Carlo perturbation simulator (`p ∈ {0, 0.3, 0.5}`).

