import React from 'react';
import {
  CandidateClaim,
  CandidateProfile,
  CompetencyDef,
  CompetencyId,
  EvidenceTier,
  ModelParameters,
} from '../model/types';
import { Lang, LEVELS_OPTIONS } from '../i18n/translations';

interface CandidateEditorProps {
  candidate: CandidateProfile;
  competencies: CompetencyDef[];
  params: ModelParameters;
  lang: Lang;
  onChange: (updated: CandidateProfile) => void;
}

const TIERS: EvidenceTier[] = ['T0', 'T1', 'T2', 'T3'];

export const CandidateEditor: React.FC<CandidateEditorProps> = ({
  candidate,
  competencies,
  params,
  lang,
  onChange,
}) => {
  const updateClaim = (compId: CompetencyId, patch: Partial<CandidateClaim>) => {
    const prev = candidate.claims[compId];
    const nextClaim = { ...prev, ...patch };
    // When attested-level mode is off, keep attestedLevel synced with claimedLevel
    if (!params.useAttestedLevel && patch.claimedLevel !== undefined) {
      nextClaim.attestedLevel = patch.claimedLevel;
    }
    onChange({
      ...candidate,
      claims: {
        ...candidate.claims,
        [compId]: nextClaim,
      },
    });
  };

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 mt-2">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {competencies.map((comp) => {
          const claim = candidate.claims[comp.id];
          return (
            <div
              key={comp.id}
              className="bg-white border border-slate-200 rounded-lg p-3 space-y-2.5"
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-semibold text-slate-900">
                  {comp.id} · {lang === 'ru' ? comp.nameRu : comp.nameEn}
                </span>
                <span className="text-[11px] font-mono-tabular text-slate-500 shrink-0">
                  r={comp.requiredLevel.toFixed(2)}
                </span>
              </div>

              <div>
                <label className="block text-[11px] text-slate-500 mb-1">
                  {lang === 'ru' ? 'Заявленный уровень a_ck' : 'Claimed level a_ck'}
                </label>
                <select
                  value={Number(claim.claimedLevel.toFixed(4))}
                  onChange={(e) =>
                    updateClaim(comp.id, { claimedLevel: parseFloat(e.target.value) })
                  }
                  className="w-full text-xs border border-slate-200 rounded-md px-2 py-1.5 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                  {LEVELS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={Number(opt.value.toFixed(4))}>
                      {lang === 'ru' ? opt.labelRu : opt.labelEn}
                    </option>
                  ))}
                </select>
              </div>

              {params.useAttestedLevel && (
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">
                    {lang === 'ru'
                      ? 'Атрибутируемый уровень λ_k(e)'
                      : 'Attested level λ_k(e)'}
                  </label>
                  <select
                    value={Number(claim.attestedLevel.toFixed(4))}
                    onChange={(e) =>
                      updateClaim(comp.id, { attestedLevel: parseFloat(e.target.value) })
                    }
                    className="w-full text-xs border border-slate-200 rounded-md px-2 py-1.5 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                    {LEVELS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={Number(opt.value.toFixed(4))}>
                        {lang === 'ru' ? opt.labelRu : opt.labelEn}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-[11px] text-slate-500 mb-1">
                  {lang === 'ru' ? 'Ярус подтверждения' : 'Evidence tier'}
                </label>
                <div className="grid grid-cols-4 gap-1 bg-slate-100 p-0.5 rounded-md">
                  {TIERS.map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => updateClaim(comp.id, { tier })}
                      className={`py-1 text-xs font-mono-tabular rounded transition-colors ${
                        claim.tier === tier
                          ? 'bg-white text-sky-700 font-semibold shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {tier}
                    </button>
                  ))}
                </div>
              </div>

              {params.useRecency && claim.tier !== 'T3' && claim.tier !== 'T0' && (
                <div>
                  <div className="flex items-center justify-between text-[11px] text-slate-600 mb-1">
                    <span>{lang === 'ru' ? 'Возраст t_e (лет)' : 'Age t_e (years)'}</span>
                    <span className="font-mono-tabular font-medium">
                      {claim.ageYears.toFixed(1)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={10}
                    step={0.2}
                    value={claim.ageYears}
                    onChange={(e) =>
                      updateClaim(comp.id, { ageYears: parseFloat(e.target.value) })
                    }
                    className="w-full h-1.5 bg-slate-200 rounded-lg cursor-pointer"
                  />
                </div>
              )}

              {params.useCorroboration && (claim.tier === 'T1' || claim.tier === 'T2') && (
                <div>
                  <div className="flex items-center justify-between text-[11px] text-slate-600 mb-1">
                    <span>
                      {lang === 'ru' ? 'Независимых источников' : 'Independent sources'}
                    </span>
                    <span className="font-mono-tabular font-medium">
                      {claim.independentSources}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-500 mb-1">
                    {lang === 'ru'
                      ? 'Артефакты одного эмитента или системы считаются за 1 источник'
                      : 'Artifacts from the same issuer or system count as 1 source'}
                  </p>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    step={1}
                    value={claim.independentSources}
                    onChange={(e) =>
                      updateClaim(comp.id, {
                        independentSources: parseInt(e.target.value, 10),
                      })
                    }
                    className="w-full h-1.5 bg-slate-200 rounded-lg cursor-pointer"
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
