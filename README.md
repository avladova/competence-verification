# Competence Verification Scenario Simulator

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

## Publishing as an Interactive GitHub Pages Site

This repository is a pure client-side static Vite application (`base: './'` in `vite.config.ts`) and includes a ready-to-run GitHub Actions workflow in `.github/workflows/deploy.yml`.

1. Create a new repository on GitHub and push all files to the `main` branch:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: competence verification simulator"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
2. On GitHub, open **Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions**.
4. Wait ~1 minute for the workflow to finish; your interactive site will be live at `https://<your-username>.github.io/<your-repo>/`.

## Local Development

```bash
npm install
npm run dev
```
