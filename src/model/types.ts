export type CompetencyId = 'EM-1' | 'QP-1' | 'SO-1';

export type EvidenceTier = 'T0' | 'T1' | 'T2' | 'T3';

export type AggregationRule = 'max' | 'lq' | 'noisy_or' | 'capped_sum';

export interface CompetencyDef {
  id: CompetencyId;
  nameRu: string;
  nameEn: string;
  indicatorsRu: string;
  indicatorsEn: string;
  requiredLevel: number; // r_k in [0, 1]
  defaultHalfLifeYears: number; // h_k
  defaultRequiredFte: number; // f_k
}

export interface EmployeeProfile {
  id: string;
  nameRu: string;
  nameEn: string;
  roleRu: string;
  roleEn: string;
  levels: Record<CompetencyId, number>; // x_{pk}
  availability: Record<CompetencyId, number>; // alpha_{pk} in [0, 1]
}

export interface CandidateClaim {
  claimedLevel: number; // a_{ck} in [0, 1]
  attestedLevel: number; // lambda_k(e) in [0, 1]
  tier: EvidenceTier;
  ageYears: number; // t_e in years
  independentSources: number; // m >= 1 for corroboration
}

export interface CandidateProfile {
  id: string;
  labelRu: string;
  labelEn: string;
  subtitleRu: string;
  subtitleEn: string;
  claims: Record<CompetencyId, CandidateClaim>;
}

export interface TierWeights {
  T0: number;
  T1: number;
  T2: number;
  T3: number;
}

export interface ModelParameters {
  aggregationRule: AggregationRule;
  lqOrder: number; // q in (1, 10]
  tierWeights: TierWeights;
  useRecency: boolean;
  halfLives: Record<CompetencyId, number>;
  useCorroboration: boolean;
  useAttestedLevel: boolean;
  useNormalizedPriority: boolean;
  useFteExtension: boolean;
  requiredFte: Record<CompetencyId, number>;
}

export interface CompetencyGapRow {
  competencyId: CompetencyId;
  requiredLevel: number; // r_k
  teamLevel: number; // u_k
  deficit: number; // g_k
  weight: number; // omega_k
  requiredFte: number; // f_k
  coveredFte: number; // c_k
  fteDeficit: number; // h_k
}

export interface TeamAnalysis {
  rows: CompetencyGapRow[];
  totalDeficit: number; // G
  teamCoverage: number; // C(u)
}

export interface CandidateCompetencyEval {
  competencyId: CompetencyId;
  claimedLevel: number;
  attestedLevel: number;
  tier: EvidenceTier;
  ageYears: number;
  independentSources: number;
  recencyFactor: number; // rho(e)
  effectiveWeight: number; // w_k(E_{ck})
  demonstratedLevel: number; // d_{ck}
  verificationPriority: number; // v_{ck}
}

export interface CandidateMetrics {
  candidate: CandidateProfile;
  perCompetency: Record<CompetencyId, CandidateCompetencyEval>;
  keywordCoverage: number;
  claimedCoverage: number; // C(a_c)
  demonstratedCoverage: number; // C(d_c)
  overstatementGap: number; // Gamma(c)
  deficitAffinity: number; // Pi(c)
  deficitClosure: number; // Delta(c)
  teamCoverageAfter: number; // C(u^{P U {c}})
  maxPriority: number;
  totalPriority: number;
  decisionStatus: 'shortlist' | 'verify' | 'exclude';
  keywordRank: number;
  evidenceRank: number;
}

export interface VerificationQueueItem {
  candidateId: string;
  candidateLabelRu: string;
  candidateLabelEn: string;
  competencyId: CompetencyId;
  priority: number;
  claimedLevel: number;
  demonstratedLevel: number;
  tier: EvidenceTier;
  reasonRu: string;
  reasonEn: string;
}

export interface AggregationComparisonRow {
  rule: AggregationRule;
  labelRu: string;
  labelEn: string;
  teamLevels: Record<CompetencyId, number>;
  totalDeficit: number;
  teamCoverage: number;
  closures: { candidateId: string; delta: number }[];
  topCandidateId: string;
}

export interface SensitivitySummary {
  baselineTopId: string;
  seed: number;
  gridTotal: number;
  gridPreserved: number;
  gridPct: number;
  monteCarloDraws: number;
  mcResults: {
    p: number;
    preservedPct: number;
  }[];
  t0ThresholdForReversal: number | null;
}

export interface ScenarioPreset {
  id: string;
  category: 'article' | 'intermediate';
  titleRu: string;
  titleEn: string;
  badgeRu: string;
  badgeEn: string;
  summaryRu: string;
  summaryEn: string;
  reviewerRefRu: string;
  reviewerRefEn: string;
  candidates: CandidateProfile[];
  paramOverrides: Partial<ModelParameters>;
}
