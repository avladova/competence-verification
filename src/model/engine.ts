import {
  AggregationComparisonRow,
  AggregationRule,
  CandidateCompetencyEval,
  CandidateMetrics,
  CandidateProfile,
  CompetencyDef,
  CompetencyId,
  EmployeeProfile,
  ModelParameters,
  SensitivitySummary,
  TeamAnalysis,
  VerificationQueueItem,
} from './types';

export function aggregateLevels(
  values: number[],
  rule: AggregationRule,
  lqOrder: number = 2
): number {
  if (values.length === 0) return 0;
  switch (rule) {
    case 'max':
      return Math.max(...values);
    case 'capped_sum':
      return Math.min(1, values.reduce((acc, v) => acc + v, 0));
    case 'lq': {
      const q = Math.max(1, lqOrder);
      const sumPow = values.reduce((acc, v) => acc + Math.pow(Math.max(0, v), q), 0);
      return Math.min(1, Math.pow(sumPow, 1 / q));
    }
    case 'noisy_or': {
      const prod = values.reduce((acc, v) => acc * (1 - Math.min(1, Math.max(0, v))), 1);
      return 1 - prod;
    }
  }
}

export function computeCoverage(
  competencies: CompetencyDef[],
  levels: Record<CompetencyId, number>
): number {
  let num = 0;
  let den = 0;
  for (const comp of competencies) {
    if (comp.requiredLevel > 0) {
      den += comp.requiredLevel;
      const val = levels[comp.id] ?? 0;
      num += comp.requiredLevel * Math.min(1, val / comp.requiredLevel);
    }
  }
  return den > 0 ? num / den : 0;
}

export function analyzeTeam(
  competencies: CompetencyDef[],
  team: EmployeeProfile[],
  params: ModelParameters
): TeamAnalysis {
  const rawRows = competencies.map((comp) => {
    const empLevels = team.map((emp) => emp.levels[comp.id] ?? 0);
    const teamLevel = aggregateLevels(empLevels, params.aggregationRule, params.lqOrder);
    const deficit = Math.max(0, comp.requiredLevel - teamLevel);

    const reqFte = params.requiredFte[comp.id] ?? comp.defaultRequiredFte;
    const coveredFte = team.reduce((acc, emp) => {
      const lvl = emp.levels[comp.id] ?? 0;
      const avail = emp.availability[comp.id] ?? 0;
      return lvl >= comp.requiredLevel - 1e-9 ? acc + avail : acc;
    }, 0);
    const fteDeficit = Math.max(0, reqFte - coveredFte);

    return {
      competencyId: comp.id,
      requiredLevel: comp.requiredLevel,
      teamLevel,
      deficit,
      weight: 0,
      requiredFte: reqFte,
      coveredFte,
      fteDeficit,
    };
  });

  const totalDeficit = rawRows.reduce((acc, r) => acc + r.deficit, 0);
  const rows = rawRows.map((r) => ({
    ...r,
    weight: totalDeficit > 1e-9 ? r.deficit / totalDeficit : 0,
  }));

  const teamLevelsRecord = rows.reduce((acc, r) => {
    acc[r.competencyId] = r.teamLevel;
    return acc;
  }, {} as Record<CompetencyId, number>);

  return {
    rows,
    totalDeficit,
    teamCoverage: computeCoverage(competencies, teamLevelsRecord),
  };
}

export function evaluateCandidates(
  competencies: CompetencyDef[],
  team: EmployeeProfile[],
  candidates: CandidateProfile[],
  params: ModelParameters
): {
  teamAnalysis: TeamAnalysis;
  metrics: CandidateMetrics[];
  verificationQueue: VerificationQueueItem[];
} {
  const teamAnalysis = analyzeTeam(competencies, team, params);
  const reqCount = competencies.filter((c) => c.requiredLevel > 0).length;

  const rawMetrics = candidates.map((candidate) => {
    const perComp = {} as Record<CompetencyId, CandidateCompetencyEval>;
    const claimedMap = {} as Record<CompetencyId, number>;
    const demonstratedMap = {} as Record<CompetencyId, number>;
    const teamWithCandidateMap = {} as Record<CompetencyId, number>;

    let keywordMatches = 0;

    for (const comp of competencies) {
      const claim = candidate.claims[comp.id];
      const gapRow = teamAnalysis.rows.find((r) => r.competencyId === comp.id)!;

      if (comp.requiredLevel > 0 && claim.claimedLevel > 0) {
        keywordMatches += 1;
      }

      const halfLife = params.halfLives[comp.id] ?? comp.defaultHalfLifeYears;
      const rho =
        params.useRecency && claim.tier !== 'T3'
          ? Math.pow(2, -Math.max(0, claim.ageYears) / Math.max(0.1, halfLife))
          : 1;

      const baseWeight = params.tierWeights[claim.tier] * rho;

      let effectiveWeight = baseWeight;
      if (params.useCorroboration && claim.tier !== 'T3' && claim.independentSources > 1) {
        const combined = 1 - Math.pow(1 - baseWeight, claim.independentSources);
        effectiveWeight = Math.min(params.tierWeights.T2, combined);
      }

      const sourceLevel = params.useAttestedLevel ? claim.attestedLevel : claim.claimedLevel;
      const demonstratedLevel = sourceLevel * effectiveWeight;

      const rawPriorityDiff = params.useNormalizedPriority
        ? Math.min(1, claim.claimedLevel / comp.requiredLevel) -
          Math.min(1, demonstratedLevel / comp.requiredLevel)
        : Math.min(claim.claimedLevel, comp.requiredLevel) -
          Math.min(demonstratedLevel, comp.requiredLevel);

      const priority = gapRow.weight * Math.max(0, rawPriorityDiff);

      claimedMap[comp.id] = claim.claimedLevel;
      demonstratedMap[comp.id] = demonstratedLevel;

      const empLevels = team.map((emp) => emp.levels[comp.id] ?? 0);
      teamWithCandidateMap[comp.id] = aggregateLevels(
        [...empLevels, demonstratedLevel],
        params.aggregationRule,
        params.lqOrder
      );

      perComp[comp.id] = {
        competencyId: comp.id,
        claimedLevel: claim.claimedLevel,
        attestedLevel: claim.attestedLevel,
        tier: claim.tier,
        ageYears: claim.ageYears,
        independentSources: claim.independentSources,
        recencyFactor: rho,
        effectiveWeight,
        demonstratedLevel,
        verificationPriority: priority,
      };
    }

    const keywordCoverage = reqCount > 0 ? keywordMatches / reqCount : 0;
    const claimedCoverage = computeCoverage(competencies, claimedMap);
    const demonstratedCoverage = computeCoverage(competencies, demonstratedMap);

    const rawGamma = claimedCoverage - demonstratedCoverage;
    const overstatementGap = params.useAttestedLevel ? Math.max(0, rawGamma) : rawGamma;

    const deficitAffinity = competencies.reduce((acc, comp) => {
      const gapRow = teamAnalysis.rows.find((r) => r.competencyId === comp.id)!;
      return acc + gapRow.weight * Math.min(1, demonstratedMap[comp.id] / comp.requiredLevel);
    }, 0);

    let remainingDeficit = 0;
    for (const comp of competencies) {
      remainingDeficit += Math.max(0, comp.requiredLevel - teamWithCandidateMap[comp.id]);
    }
    const deficitClosure =
      teamAnalysis.totalDeficit > 1e-9
        ? 1 - remainingDeficit / teamAnalysis.totalDeficit
        : 0;

    const teamCoverageAfter = computeCoverage(competencies, teamWithCandidateMap);

    const priorities = Object.values(perComp).map((e) => e.verificationPriority);
    const maxPriority = Math.max(0, ...priorities);
    const totalPriority = priorities.reduce((a, b) => a + b, 0);

    const decisionStatus: 'shortlist' | 'verify' | 'exclude' =
      deficitClosure > 1e-6
        ? 'shortlist'
        : maxPriority > 1e-6
        ? 'verify'
        : 'exclude';

    return {
      candidate,
      perCompetency: perComp,
      keywordCoverage,
      claimedCoverage,
      demonstratedCoverage,
      overstatementGap,
      deficitAffinity,
      deficitClosure,
      teamCoverageAfter,
      maxPriority,
      totalPriority,
      decisionStatus,
      keywordRank: 1,
      evidenceRank: 1,
    };
  });

  // Compute competition ranks (1-indexed)
  const sortedByKeyword = [...rawMetrics].sort(
    (a, b) => b.keywordCoverage - a.keywordCoverage || b.claimedCoverage - a.claimedCoverage
  );
  const sortedByEvidence = [...rawMetrics].sort(
    (a, b) =>
      b.deficitClosure - a.deficitClosure ||
      b.deficitAffinity - a.deficitAffinity ||
      b.totalPriority - a.totalPriority
  );

  for (const m of rawMetrics) {
    m.keywordRank =
      sortedByKeyword.findIndex(
        (x) => Math.abs(x.keywordCoverage - m.keywordCoverage) < 1e-6
      ) + 1;
    m.evidenceRank =
      sortedByEvidence.findIndex(
        (x) =>
          Math.abs(x.deficitClosure - m.deficitClosure) < 1e-6 &&
          Math.abs(x.deficitAffinity - m.deficitAffinity) < 1e-6
      ) + 1;
  }

  // Build verification queue sorted by priority descending
  const verificationQueue: VerificationQueueItem[] = [];
  for (const m of rawMetrics) {
    for (const comp of competencies) {
      const ev = m.perCompetency[comp.id];
      if (ev.verificationPriority > 1e-4) {
        const isAged = ev.recencyFactor < 0.99;
        const reasonRu =
          ev.tier === 'T0'
            ? 'Нет подтверждений (T0) в дефицитной компетенции'
            : isAged
            ? `Подтверждение устарело (ρ=${ev.recencyFactor.toFixed(2)}), нужна повторная проверка`
            : 'Уровень не доведён до задания под контролем (T3)';
        const reasonEn =
          ev.tier === 'T0'
            ? 'No evidence (T0) in deficit competency'
            : isAged
            ? `Evidence aged (ρ=${ev.recencyFactor.toFixed(2)}), route to re-verification`
            : 'Below controlled-conditions anchor (T3)';

        verificationQueue.push({
          candidateId: m.candidate.id,
          candidateLabelRu: m.candidate.labelRu,
          candidateLabelEn: m.candidate.labelEn,
          competencyId: comp.id,
          priority: ev.verificationPriority,
          claimedLevel: ev.claimedLevel,
          demonstratedLevel: ev.demonstratedLevel,
          tier: ev.tier,
          reasonRu,
          reasonEn,
        });
      }
    }
  }
  verificationQueue.sort((a, b) => b.priority - a.priority);

  return { teamAnalysis, metrics: rawMetrics, verificationQueue };
}

export function compareAggregationRules(
  competencies: CompetencyDef[],
  team: EmployeeProfile[],
  candidates: CandidateProfile[],
  params: ModelParameters
): AggregationComparisonRow[] {
  const rules: { rule: AggregationRule; labelRu: string; labelEn: string; q?: number }[] = [
    { rule: 'max', labelRu: 'Лучший сотрудник (max)', labelEn: 'Best employee (max)' },
    {
      rule: 'lq',
      labelRu: `Промежуточное (L_q, q=${params.lqOrder.toFixed(1).replace(/\.0$/, '')})`,
      labelEn: `Intermediate (L_q, q=${params.lqOrder.toFixed(1).replace(/\.0$/, '')})`,
      q: params.lqOrder,
    },
    { rule: 'noisy_or', labelRu: 'Шумное ИЛИ (Noisy-OR)', labelEn: 'Noisy-OR' },
    { rule: 'capped_sum', labelRu: 'Ограниченная сумма', labelEn: 'Capped sum' },
  ];

  return rules.map((r) => {
    const tempParams: ModelParameters = {
      ...params,
      aggregationRule: r.rule,
      lqOrder: r.q ?? params.lqOrder,
    };
    const { teamAnalysis, metrics } = evaluateCandidates(
      competencies,
      team,
      candidates,
      tempParams
    );

    const teamLevels = {} as Record<CompetencyId, number>;
    for (const row of teamAnalysis.rows) {
      teamLevels[row.competencyId] = row.teamLevel;
    }

    const sorted = [...metrics].sort(
      (a, b) => b.deficitClosure - a.deficitClosure || b.deficitAffinity - a.deficitAffinity
    );

    return {
      rule: r.rule,
      labelRu: r.labelRu,
      labelEn: r.labelEn,
      teamLevels,
      totalDeficit: teamAnalysis.totalDeficit,
      teamCoverage: teamAnalysis.teamCoverage,
      closures: metrics.map((m) => ({ candidateId: m.candidate.id, delta: m.deficitClosure })),
      topCandidateId: sorted[0]?.candidate.id ?? '',
    };
  });
}

// Deterministic Mulberry32 PRNG for reproducible sensitivity draws
function createPrng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getStrictDeltaLeader(metrics: CandidateMetrics[]): string | null {
  const sorted = [...metrics].sort((a, b) => b.deficitClosure - a.deficitClosure);
  if (sorted.length === 0) return null;
  if (sorted[0].deficitClosure <= 1e-9) return null;
  if (sorted.length > 1 && Math.abs(sorted[0].deficitClosure - sorted[1].deficitClosure) <= 1e-9) {
    return null;
  }
  return sorted[0].candidate.id;
}

export function runSensitivityAnalysis(
  competencies: CompetencyDef[],
  team: EmployeeProfile[],
  candidates: CandidateProfile[],
  params: ModelParameters,
  drawsPerMode: number = 20000,
  seed: number = 202604
): SensitivitySummary {
  const baseline = evaluateCandidates(competencies, team, candidates, params);
  const baselineTopId = getStrictDeltaLeader(baseline.metrics) ?? '';

  // 1. Grid over w(T1) in [0.25, 0.75] and w(T2) in [0.50, 0.95] with w(T1) <= w(T2)
  let gridTotal = 0;
  let gridPreserved = 0;

  for (let i = 0; i <= 10; i++) {
    const w1 = Number((0.25 + i * 0.05).toFixed(2));
    for (let j = 0; j <= 9; j++) {
      const w2 = Number((0.5 + j * 0.05).toFixed(2));
      if (w1 <= w2 + 1e-9) {
        gridTotal += 1;
        const pTest: ModelParameters = {
          ...params,
          tierWeights: { ...params.tierWeights, T1: w1, T2: w2 },
        };
        const res = evaluateCandidates(competencies, team, candidates, pTest);
        if (baselineTopId && getStrictDeltaLeader(res.metrics) === baselineTopId) {
          gridPreserved += 1;
        }
      }
    }
  }

  // 2. Monte Carlo perturbation of claimed/attested levels by +-1/3 with probability p in {0, 0.3, 0.5}
  const prng = createPrng(seed);
  const pValues = [0, 0.3, 0.5];
  const mcResults = pValues.map((p) => {
    let preserved = 0;
    for (let d = 0; d < drawsPerMode; d++) {
      let w1 = 0.25 + prng() * 0.5;
      let w2 = 0.5 + prng() * 0.45;
      while (w1 > w2) {
        w1 = 0.25 + prng() * 0.5;
        w2 = 0.5 + prng() * 0.45;
      }

      const perturbedCandidates: CandidateProfile[] =
        p === 0
          ? candidates
          : candidates.map((cand) => {
              const newClaims = { ...cand.claims };
              for (const comp of competencies) {
                const orig = cand.claims[comp.id];
                if (orig.claimedLevel > 0 && prng() < p) {
                  const delta = prng() < 0.5 ? -1 / 3 : 1 / 3;
                  const nextClaimed = Math.min(1, Math.max(1 / 3, orig.claimedLevel + delta));
                  const nextAttested = Math.min(1, Math.max(1 / 3, orig.attestedLevel + delta));
                  newClaims[comp.id] = {
                    ...orig,
                    claimedLevel: nextClaimed,
                    attestedLevel: nextAttested,
                  };
                }
              }
              return { ...cand, claims: newClaims };
            });

      const res = evaluateCandidates(competencies, team, perturbedCandidates, {
        ...params,
        tierWeights: { ...params.tierWeights, T1: w1, T2: w2 },
      });
      if (baselineTopId && getStrictDeltaLeader(res.metrics) === baselineTopId) {
        preserved += 1;
      }
    }
    return {
      p,
      preservedPct: (preserved / drawsPerMode) * 100,
    };
  });

  // 3. Find w(T0) threshold where leader flips (if any)
  let t0ThresholdForReversal: number | null = null;
  for (let step = 1; step <= 1000; step++) {
    const w0 = step / 1000;
    const res = evaluateCandidates(competencies, team, candidates, {
      ...params,
      tierWeights: { ...params.tierWeights, T0: w0 },
    });
    if (baselineTopId && getStrictDeltaLeader(res.metrics) !== baselineTopId) {
      t0ThresholdForReversal = w0;
      break;
    }
  }

  return {
    baselineTopId,
    seed,
    gridTotal,
    gridPreserved,
    gridPct: gridTotal > 0 ? (gridPreserved / gridTotal) * 100 : 100,
    monteCarloDraws: drawsPerMode,
    mcResults,
    t0ThresholdForReversal,
  };
}
