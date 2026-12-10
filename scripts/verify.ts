/**
 * Reproduces the numbers reported in the article (Tables 3A, 5, 6, 7).
 * Run: npm run verify   (exits with code 1 if any value deviates)
 */
import {
  COMPETENCIES,
  DEFAULT_PARAMETERS,
  DEFAULT_TEAM,
  SCENARIO_PRESETS,
} from '../src/model/presets';
import {
  compareAggregationRules,
  evaluateCandidates,
  runSensitivityAnalysis,
} from '../src/model/engine';
import type { ModelParameters } from '../src/model/types';

let failed = 0;
const check = (label: string, got: number, want: number, tol = 0.0015) => {
  const ok = Math.abs(got - want) <= tol;
  if (!ok) failed += 1;
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${label}: got ${got.toFixed(4)}, expected ${want}`);
};

const preset = (id: string) => {
  const s = SCENARIO_PRESETS.find((p) => p.id === id)!;
  const params: ModelParameters = { ...DEFAULT_PARAMETERS, ...s.paramOverrides };
  return { s, params };
};

// Table 5 (Scenario 1) and Table 6 (Scenario 2): keyword, claimed, demonstrated, Gamma, Pi, Delta
const expected: Record<string, Record<string, number[]>> = {
  'scenario-1': {
    A: [1.0, 1.0, 0.214, 0.786, 0.0, 0.0],
    B: [0.667, 0.571, 0.5, 0.071, 0.694, 0.5],
    C: [0.333, 0.286, 0.286, 0.0, 0.0, 0.0],
  },
  'scenario-2': {
    D: [1.0, 1.0, 0.929, 0.071, 1.0, 1.0],
    E: [0.667, 0.571, 0.429, 0.143, 0.583, 0.333],
    F: [0.333, 0.286, 0.214, 0.071, 0.0, 0.0],
  },
};
for (const [id, rows] of Object.entries(expected)) {
  const { s, params } = preset(id);
  const { metrics } = evaluateCandidates(COMPETENCIES, DEFAULT_TEAM, s.candidates, params);
  for (const m of metrics) {
    const w = rows[m.candidate.id];
    const g = [
      m.keywordCoverage,
      m.claimedCoverage,
      m.demonstratedCoverage,
      m.overstatementGap,
      m.deficitAffinity,
      m.deficitClosure,
    ];
    ['keyword', 'claimed', 'demonstrated', 'Gamma', 'Pi', 'Delta'].forEach((n, i) =>
      check(`${id} ${m.candidate.id} ${n}`, g[i], w[i])
    );
  }
}

// Verification priorities (Section 4): A: QP-1 0.667, SO-1 0.333; B: SO-1 0.083
{
  const { s, params } = preset('scenario-1');
  const { verificationQueue: q } = evaluateCandidates(COMPETENCIES, DEFAULT_TEAM, s.candidates, params);
  const pr = (c: string, k: string) => q.find((x) => x.candidateId === c && x.competencyId === k)!.priority;
  check('priority A QP-1', pr('A', 'QP-1'), 0.667);
  check('priority A SO-1', pr('A', 'SO-1'), 0.333);
  check('priority B SO-1', pr('B', 'SO-1'), 0.083);
}

// Table 3A: aggregation rules (Scenario 1)
{
  const { s, params } = preset('scenario-1');
  const rows = compareAggregationRules(COMPETENCIES, DEFAULT_TEAM, s.candidates, { ...params, lqOrder: 2 });
  const want: Record<string, [number, number, number]> = {
    max: [1.0, 0.571, 0.5],
    lq: [0.724, 0.69, 0.746],
    noisy_or: [0.556, 0.762, 0.733],
    capped_sum: [0.333, 0.857, 1.0],
  };
  for (const r of rows) {
    const [G, cov, dB] = want[r.rule];
    check(`3A ${r.rule} G`, r.totalDeficit, G);
    check(`3A ${r.rule} coverage`, r.teamCoverage, cov);
    check(`3A ${r.rule} Delta_B`, r.closures.find((c) => c.candidateId === 'B')!.delta, dB);
  }
}

// Table 7: sensitivity (20,000 draws, seed 202604)
{
  const want: Record<string, number[]> = {
    'scenario-1': [100, 97.7, 93.5],
    'scenario-2': [100, 99.1, 97.8],
  };
  for (const id of Object.keys(want)) {
    const { s, params } = preset(id);
    const r = runSensitivityAnalysis(COMPETENCIES, DEFAULT_TEAM, s.candidates, params, 20000, 202604);
    check(`${id} grid cells`, r.gridTotal, 95, 0);
    check(`${id} grid preserved`, r.gridPreserved, 95, 0);
    r.mcResults.forEach((m, i) => check(`${id} MC p=${m.p}`, m.preservedPct, want[id][i], 0.06));
    if (id === 'scenario-1') check('T0 reversal threshold (analytic 0.583)', r.t0ThresholdForReversal ?? -1, 0.584, 0.002);
  }
}

console.log(failed === 0 ? '\nAll checks passed.' : `\n${failed} check(s) failed.`);
process.exit(failed === 0 ? 0 : 1);
