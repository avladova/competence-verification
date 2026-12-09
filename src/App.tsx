import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  MinusCircle,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  Download,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  COMPETENCIES,
  DEFAULT_PARAMETERS,
  DEFAULT_TEAM,
  SCENARIO_PRESETS,
} from './model/presets';
import {
  compareAggregationRules,
  evaluateCandidates,
  runSensitivityAnalysis,
} from './model/engine';
import {
  AggregationRule,
  CandidateProfile,
  CompetencyId,
  EmployeeProfile,
  ModelParameters,
} from './model/types';
import { Lang, TEXT } from './i18n/translations';
import { ComparisonChart } from './components/ComparisonChart';
import { CandidateEditor } from './components/CandidateEditor';
import { TeamFtePanel } from './components/TeamFtePanel';
import { SensitivityPanel } from './components/SensitivityPanel';

function clonePresetData(presetId: string): {
  candidates: CandidateProfile[];
  params: ModelParameters;
} {
  const preset = SCENARIO_PRESETS.find((p) => p.id === presetId) ?? SCENARIO_PRESETS[0];
  const candidates = preset.candidates.map((c) => ({
    ...c,
    claims: {
      'EM-1': { ...c.claims['EM-1'] },
      'QP-1': { ...c.claims['QP-1'] },
      'SO-1': { ...c.claims['SO-1'] },
    },
  }));
  const params: ModelParameters = {
    ...DEFAULT_PARAMETERS,
    tierWeights: { ...DEFAULT_PARAMETERS.tierWeights },
    halfLives: { ...DEFAULT_PARAMETERS.halfLives },
    requiredFte: { ...DEFAULT_PARAMETERS.requiredFte },
    ...preset.paramOverrides,
  };
  return { candidates, params };
}

export default function App() {
  const [lang, setLang] = useState<Lang>('ru');
  const [activePresetId, setActivePresetId] = useState<string>(SCENARIO_PRESETS[0].id);

  const initial = useMemo(() => clonePresetData(SCENARIO_PRESETS[0].id), []);
  const [candidates, setCandidates] = useState<CandidateProfile[]>(initial.candidates);
  const [team, setTeam] = useState<EmployeeProfile[]>(() =>
    DEFAULT_TEAM.map((e) => ({
      ...e,
      levels: { ...e.levels },
      availability: { ...e.availability },
    }))
  );
  const [params, setParams] = useState<ModelParameters>(initial.params);
  const [expandedCandidateId, setExpandedCandidateId] = useState<string | null>(null);
  const [sensitivityDraws, setSensitivityDraws] = useState<number>(5000);
  const [sensitivitySeedTick, setSensitivitySeedTick] = useState<number>(0);

  const t = TEXT[lang];
  const activePreset =
    SCENARIO_PRESETS.find((p) => p.id === activePresetId) ?? SCENARIO_PRESETS[0];

  const handleSelectPreset = (presetId: string) => {
    const next = clonePresetData(presetId);
    setActivePresetId(presetId);
    setCandidates(next.candidates);
    setParams(next.params);
    setExpandedCandidateId(null);
  };

  const handleReset = () => {
    handleSelectPreset(activePresetId);
    setTeam(
      DEFAULT_TEAM.map((e) => ({
        ...e,
        levels: { ...e.levels },
        availability: { ...e.availability },
      }))
    );
  };

  const updateParams = (patch: Partial<ModelParameters>) => {
    setParams((prev) => ({ ...prev, ...patch }));
  };

  const handleUpdateCandidate = (updated: CandidateProfile) => {
    setCandidates((prev) =>
      prev.map((c) => (c.id === updated.id ? updated : c))
    );
  };

  const handleAddCandidate = () => {
    const idx = candidates.length + 1;
    const newId = `K${idx}`;
    const newCand: CandidateProfile = {
      id: newId,
      labelRu: `Кандидат ${newId}`,
      labelEn: `Candidate ${newId}`,
      subtitleRu: 'Новый профиль',
      subtitleEn: 'Custom profile',
      claims: {
        'EM-1': { claimedLevel: 2 / 3, attestedLevel: 2 / 3, tier: 'T1', ageYears: 0, independentSources: 1 },
        'QP-1': { claimedLevel: 2 / 3, attestedLevel: 2 / 3, tier: 'T2', ageYears: 0, independentSources: 1 },
        'SO-1': { claimedLevel: 1 / 3, attestedLevel: 1 / 3, tier: 'T1', ageYears: 0, independentSources: 1 },
      },
    };
    setCandidates((prev) => [...prev, newCand]);
    setExpandedCandidateId(newId);
  };

  const handleRemoveCandidate = (id: string) => {
    if (candidates.length <= 1) return;
    setCandidates((prev) => prev.filter((c) => c.id !== id));
    if (expandedCandidateId === id) setExpandedCandidateId(null);
  };

  const evaluation = useMemo(
    () => evaluateCandidates(COMPETENCIES, team, candidates, params),
    [team, candidates, params]
  );

  const aggregationRows = useMemo(
    () => compareAggregationRules(COMPETENCIES, team, candidates, params),
    [team, candidates, params]
  );

  const sensitivitySummary = useMemo(
    () =>
      runSensitivityAnalysis(
        COMPETENCIES,
        team,
        candidates,
        params,
        sensitivityDraws
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [team, candidates, params, sensitivityDraws, sensitivitySeedTick]
  );

  const keywordLeader = useMemo(() => {
    return [...evaluation.metrics].sort(
      (a, b) => b.keywordCoverage - a.keywordCoverage || b.claimedCoverage - a.claimedCoverage
    )[0];
  }, [evaluation.metrics]);

  const evidenceLeader = useMemo(() => {
    return [...evaluation.metrics].sort(
      (a, b) => b.deficitClosure - a.deficitClosure || b.deficitAffinity - a.deficitAffinity
    )[0];
  }, [evaluation.metrics]);

  const handleExportCsv = () => {
    const header = [
      'Candidate',
      'KeywordCoverage',
      'ClaimedCoverage',
      'DemonstratedCoverage',
      'Gamma',
      'Pi',
      'Delta',
      'TeamCoverageAfter',
      'Decision',
    ];
    const rows = evaluation.metrics.map((m) => [
      m.candidate.id,
      m.keywordCoverage.toFixed(3),
      m.claimedCoverage.toFixed(3),
      m.demonstratedCoverage.toFixed(3),
      m.overstatementGap.toFixed(3),
      m.deficitAffinity.toFixed(3),
      m.deficitClosure.toFixed(3),
      (m.teamCoverageAfter * 100).toFixed(1) + '%',
      m.decisionStatus,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shortlist-${activePresetId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* 3-zone Commercial Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-[1360px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#scenarios"
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 font-display"
          >
            {t.brand}
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a
              href="#scenarios"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.navScenarios}
            </a>
            <a
              href="#team"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.navTeam}
            </a>
            <a
              href="#sensitivity"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.navSensitivity}
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t.exportCsv}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1360px] mx-auto px-6 py-8 space-y-8">
        <section id="scenarios" className="space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
            <div className="max-w-3xl space-y-1.5">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
                {t.heroTitle}
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                {t.heroSubtitle}
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg text-xs">
                <button
                  type="button"
                  onClick={() => setLang('ru')}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap ${
                    lang === 'ru'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  RU
                </button>
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap ${
                    lang === 'en'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  EN
                </button>
              </div>

              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t.resetPreset}</span>
              </button>
            </div>
          </div>

          {/* Compact 4-Preset Selector */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {SCENARIO_PRESETS.map((preset) => {
                const active = preset.id === activePresetId;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset.id)}
                    className={`text-left p-3 rounded-lg border transition-colors ${
                      active
                        ? 'bg-sky-50 border-sky-300 text-slate-900'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100/80'
                    }`}
                  >
                    <div className="text-[11px] text-slate-500">
                      {lang === 'ru' ? preset.badgeRu : preset.badgeEn}
                    </div>
                    <div className="text-xs font-semibold mt-0.5 leading-snug">
                      {lang === 'ru' ? preset.titleRu : preset.titleEn}
                    </div>
                  </button>
                );
              })}
            </div>

            <p className="text-xs text-slate-600 pt-2 border-t border-slate-100 leading-relaxed">
              {lang === 'ru' ? activePreset.summaryRu : activePreset.summaryEn}
            </p>
          </div>

          {/* 4-Metric KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">{t.teamCoverage}</div>
              <div className="text-2xl font-bold font-mono-tabular text-slate-900 mt-1">
                {(evaluation.teamAnalysis.teamCoverage * 100).toFixed(1)}%
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">{t.totalDeficit}</div>
              <div className="text-2xl font-bold font-mono-tabular text-slate-900 mt-1">
                {evaluation.teamAnalysis.totalDeficit.toFixed(2)}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">{t.keywordLeader}</div>
              <div className="text-lg font-bold text-slate-900 mt-1 truncate">
                {keywordLeader
                  ? lang === 'ru'
                    ? keywordLeader.candidate.labelRu
                    : keywordLeader.candidate.labelEn
                  : '—'}
                {keywordLeader && (
                  <span className="ml-2 text-sm font-mono-tabular font-medium text-slate-500">
                    {(keywordLeader.keywordCoverage * 100).toFixed(0)}%
                  </span>
                )}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">{t.evidenceLeader}</div>
              <div className="text-lg font-bold text-sky-700 mt-1 truncate">
                {evidenceLeader
                  ? lang === 'ru'
                    ? evidenceLeader.candidate.labelRu
                    : evidenceLeader.candidate.labelEn
                  : '—'}
                {evidenceLeader && (
                  <span className="ml-2 text-sm font-mono-tabular font-medium text-sky-600">
                    Δ={evidenceLeader.deficitClosure.toFixed(2)}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Two-Zone Recruiter Workspace */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Left Stage */}
            <div className="xl:col-span-8 space-y-6">
              <ComparisonChart metrics={evaluation.metrics} lang={lang} />

              {/* Candidate Table */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <h2 className="text-base font-semibold text-slate-900">
                    {t.resultsTitle}
                  </h2>
                  <button
                    type="button"
                    onClick={handleAddCandidate}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-sky-700 bg-sky-50 border border-sky-200 rounded-lg hover:bg-sky-100 transition-colors whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{t.addCandidate}</span>
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2 pr-3 font-medium">{t.colCandidate}</th>
                        <th className="py-2 px-2 font-medium text-right">{t.colKeyword}</th>
                        <th className="py-2 px-2 font-medium text-right">{t.colClaimed}</th>
                        <th className="py-2 px-2 font-medium text-right">
                          {t.colDemonstrated}
                        </th>
                        <th className="py-2 px-2 font-medium text-right">{t.colGamma}</th>
                        <th className="py-2 px-2 font-medium text-right">{t.colPi}</th>
                        <th className="py-2 px-2 font-medium text-right">{t.colDelta}</th>
                        <th className="py-2 px-2 font-medium">{t.colDecision}</th>
                        <th className="py-2 pl-2 font-medium text-right" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {evaluation.metrics.map((m) => {
                        const isExpanded = expandedCandidateId === m.candidate.id;
                        return (
                          <React.Fragment key={m.candidate.id}>
                            <tr className="hover:bg-slate-50/70 transition-colors">
                              <td className="py-3 pr-3">
                                <div className="font-semibold text-slate-900">
                                  {lang === 'ru'
                                    ? m.candidate.labelRu
                                    : m.candidate.labelEn}
                                </div>
                                <div className="text-[11px] text-slate-500">
                                  {lang === 'ru'
                                    ? m.candidate.subtitleRu
                                    : m.candidate.subtitleEn}
                                </div>
                              </td>
                              <td className="py-3 px-2 text-right font-mono-tabular text-slate-700">
                                {(m.keywordCoverage * 100).toFixed(0)}%
                              </td>
                              <td className="py-3 px-2 text-right font-mono-tabular text-slate-700">
                                {m.claimedCoverage.toFixed(2)}
                              </td>
                              <td className="py-3 px-2 text-right font-mono-tabular text-slate-700">
                                {m.demonstratedCoverage.toFixed(2)}
                              </td>
                              <td
                                className={`py-3 px-2 text-right font-mono-tabular font-medium ${
                                  m.overstatementGap > 0.3
                                    ? 'text-amber-700'
                                    : 'text-slate-700'
                                }`}
                              >
                                {m.overstatementGap.toFixed(2)}
                              </td>
                              <td className="py-3 px-2 text-right font-mono-tabular text-slate-700">
                                {m.deficitAffinity.toFixed(2)}
                              </td>
                              <td className="py-3 px-2 text-right font-mono-tabular font-semibold text-sky-700 whitespace-nowrap">
                                {m.deficitClosure.toFixed(2)}{' '}
                                <span className="font-normal text-slate-500">
                                  ({(m.teamCoverageAfter * 100).toFixed(0)}%)
                                </span>
                              </td>
                              <td className="py-3 px-2 whitespace-nowrap">
                                {m.decisionStatus === 'shortlist' && (
                                  <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    {t.statusShortlist}
                                  </span>
                                )}
                                {m.decisionStatus === 'verify' && (
                                  <span className="inline-flex items-center gap-1 text-amber-700 font-medium">
                                    <AlertTriangle className="w-3.5 h-3.5" />
                                    {t.statusVerify}
                                  </span>
                                )}
                                {m.decisionStatus === 'exclude' && (
                                  <span className="inline-flex items-center gap-1 text-slate-500 font-medium">
                                    <MinusCircle className="w-3.5 h-3.5" />
                                    {t.statusExclude}
                                  </span>
                                )}
                              </td>
                              <td className="py-3 pl-2 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedCandidateId(
                                        isExpanded ? null : m.candidate.id
                                      )
                                    }
                                    className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-700 hover:text-sky-700 hover:bg-slate-100 rounded transition-colors"
                                  >
                                    <span>
                                      {isExpanded ? t.hideProfile : t.editProfile}
                                    </span>
                                    {isExpanded ? (
                                      <ChevronUp className="w-3 h-3" />
                                    ) : (
                                      <ChevronDown className="w-3 h-3" />
                                    )}
                                  </button>
                                  {candidates.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleRemoveCandidate(m.candidate.id)
                                      }
                                      title={t.removeCandidate}
                                      className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                            {isExpanded && (
                              <tr>
                                <td colSpan={9} className="pb-4">
                                  <CandidateEditor
                                    candidate={m.candidate}
                                    competencies={COMPETENCIES}
                                    params={params}
                                    lang={lang}
                                    onChange={handleUpdateCandidate}
                                  />
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Assessment Plan */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <div className="flex items-baseline justify-between gap-4">
                  <h2 className="text-base font-semibold text-slate-900">
                    {t.queueTitle}
                  </h2>
                  <span className="text-xs font-mono-tabular text-slate-500">
                    {evaluation.verificationQueue.length}{' '}
                    {lang === 'ru' ? 'задач' : 'tasks'}
                  </span>
                </div>

                {evaluation.verificationQueue.length === 0 ? (
                  <p className="text-xs text-slate-500 py-2">{t.queueEmpty}</p>
                ) : (
                  <div className="divide-y divide-slate-100 text-xs">
                    {evaluation.verificationQueue.map((item, idx) => (
                      <div
                        key={`${item.candidateId}-${item.competencyId}`}
                        className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div className="flex items-baseline gap-2.5">
                          <span className="font-mono-tabular text-slate-400 w-5">
                            {idx + 1}.
                          </span>
                          <span className="font-semibold text-slate-900">
                            {lang === 'ru'
                              ? item.candidateLabelRu
                              : item.candidateLabelEn}
                          </span>
                          <span className="font-mono-tabular font-semibold text-sky-700">
                            {item.competencyId}
                          </span>
                          <span className="text-slate-500">
                            {lang === 'ru' ? item.reasonRu : item.reasonEn}
                          </span>
                        </div>
                        <div className="flex items-center gap-4 font-mono-tabular shrink-0 pl-7 sm:pl-0">
                          <span className="text-slate-500">
                            {item.claimedLevel.toFixed(2)} →{' '}
                            {item.demonstratedLevel.toFixed(2)} ({item.tier})
                          </span>
                          <span className="font-semibold text-amber-700">
                            v = {item.priority.toFixed(3)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right Scoring Deck */}
            <aside className="xl:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-6">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <SlidersHorizontal className="w-4 h-4 text-sky-600" />
                <h2 className="text-sm font-semibold text-slate-900">
                  {t.controlsTitle}
                </h2>
              </div>

              {/* 1. Team Aggregation */}
              <div className="space-y-2.5">
                <div className="text-xs font-semibold text-slate-800">
                  {t.aggSection}
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  {(
                    [
                      { id: 'max', label: t.aggMax },
                      { id: 'lq', label: t.aggLq },
                      { id: 'noisy_or', label: t.aggNoisyOr },
                      { id: 'capped_sum', label: t.aggCappedSum },
                    ] as { id: AggregationRule; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateParams({ aggregationRule: opt.id })}
                      className={`text-left px-3 py-2 rounded-lg text-xs border transition-colors ${
                        params.aggregationRule === opt.id
                          ? 'bg-sky-50 border-sky-300 text-sky-900 font-semibold'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {params.aggregationRule === 'lq' && (
                  <div className="pt-1">
                    <div className="flex justify-between text-xs text-slate-600 mb-1">
                      <span>{t.lqOrderLabel}</span>
                      <span className="font-mono-tabular font-semibold">
                        q = {params.lqOrder.toFixed(1)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1.1}
                      max={6.0}
                      step={0.1}
                      value={params.lqOrder}
                      onChange={(e) =>
                        updateParams({ lqOrder: parseFloat(e.target.value) })
                      }
                      className="w-full h-1.5 bg-slate-200 rounded-lg cursor-pointer"
                    />
                  </div>
                )}
              </div>

              {/* 2. Tier Weights */}
              <div className="space-y-3 pt-4 border-t border-slate-100">
                <div className="text-xs font-semibold text-slate-800">
                  {t.tierWeightsTitle}
                </div>

                {(
                  [
                    { key: 'T0', label: t.tierT0, max: 1.0 },
                    { key: 'T1', label: t.tierT1, max: 1.0 },
                    { key: 'T2', label: t.tierT2, max: 1.0 },
                  ] as const
                ).map((item) => (
                  <div key={item.key}>
                    <div className="flex justify-between text-xs text-slate-600 mb-1">
                      <span>{item.label}</span>
                      <span className="font-mono-tabular font-semibold text-slate-900">
                        {params.tierWeights[item.key].toFixed(2)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={item.max}
                      step={0.05}
                      value={params.tierWeights[item.key]}
                      onChange={(e) =>
                        updateParams({
                          tierWeights: {
                            ...params.tierWeights,
                            [item.key]: parseFloat(e.target.value),
                          },
                        })
                      }
                      className="w-full h-1.5 bg-slate-200 rounded-lg cursor-pointer"
                    />
                  </div>
                ))}

                <div className="flex justify-between text-xs text-slate-500 pt-1">
                  <span>{t.tierT3}</span>
                  <span className="font-mono-tabular font-semibold text-slate-800">
                    {params.tierWeights.T3.toFixed(2)}
                  </span>
                </div>
              </div>

              {/* 3. Scoring Filters */}
              <div className="space-y-3 pt-4 border-t border-slate-100">
                <div className="text-xs font-semibold text-slate-800">
                  {t.extensionsTitle}
                </div>

                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={params.useRecency}
                    onChange={(e) => updateParams({ useRecency: e.target.checked })}
                    className="mt-0.5 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                  />
                  <div>
                    <div className="text-xs font-medium text-slate-900">
                      {t.extRecency}
                    </div>
                    <div className="text-[11px] text-slate-500">{t.extRecencyHint}</div>
                  </div>
                </label>

                {params.useRecency && (
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-2">
                    <div className="text-[11px] font-medium text-slate-600">
                      {t.halfLifeLabel}
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {(['EM-1', 'QP-1', 'SO-1'] as CompetencyId[]).map((cid) => (
                        <div key={cid}>
                          <label className="block text-[10px] font-mono-tabular text-slate-500 mb-0.5">
                            {cid}
                          </label>
                          <input
                            type="number"
                            min={0.5}
                            max={20}
                            step={0.5}
                            value={params.halfLives[cid]}
                            onChange={(e) =>
                              updateParams({
                                halfLives: {
                                  ...params.halfLives,
                                  [cid]: Math.max(0.5, parseFloat(e.target.value) || 3),
                                },
                              })
                            }
                            className="w-full text-xs font-mono-tabular border border-slate-200 rounded px-1.5 py-1 bg-white"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={params.useCorroboration}
                    onChange={(e) =>
                      updateParams({ useCorroboration: e.target.checked })
                    }
                    className="mt-0.5 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                  />
                  <div>
                    <div className="text-xs font-medium text-slate-900">
                      {t.extCorrob}
                    </div>
                    <div className="text-[11px] text-slate-500">{t.extCorrobHint}</div>
                  </div>
                </label>

                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={params.useAttestedLevel}
                    onChange={(e) =>
                      updateParams({ useAttestedLevel: e.target.checked })
                    }
                    className="mt-0.5 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                  />
                  <div>
                    <div className="text-xs font-medium text-slate-900">
                      {t.extAttested}
                    </div>
                    <div className="text-[11px] text-slate-500">{t.extAttestedHint}</div>
                  </div>
                </label>
              </div>
            </aside>
          </div>
        </section>

        {/* Section 2: Team Capacity & FTE */}
        <TeamFtePanel
          competencies={COMPETENCIES}
          team={team}
          teamAnalysis={evaluation.teamAnalysis}
          aggregationRows={aggregationRows}
          params={params}
          lang={lang}
          onUpdateTeam={setTeam}
          onUpdateParams={updateParams}
        />

        {/* Section 3: Shortlist Stability */}
        <SensitivityPanel
          summary={sensitivitySummary}
          drawsCount={sensitivityDraws}
          lang={lang}
          onChangeDraws={setSensitivityDraws}
          onRerun={() => setSensitivitySeedTick((x) => x + 1)}
        />
      </main>
    </div>
  );
}
