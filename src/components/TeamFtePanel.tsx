import React from 'react';
import {
  AggregationComparisonRow,
  CompetencyDef,
  CompetencyId,
  EmployeeProfile,
  ModelParameters,
  TeamAnalysis,
} from '../model/types';
import { Lang, LEVELS_OPTIONS, TEXT } from '../i18n/translations';

interface TeamFtePanelProps {
  competencies: CompetencyDef[];
  team: EmployeeProfile[];
  teamAnalysis: TeamAnalysis;
  aggregationRows: AggregationComparisonRow[];
  params: ModelParameters;
  lang: Lang;
  onUpdateTeam: (nextTeam: EmployeeProfile[]) => void;
  onUpdateParams: (patch: Partial<ModelParameters>) => void;
}

export const TeamFtePanel: React.FC<TeamFtePanelProps> = ({
  competencies,
  team,
  teamAnalysis,
  aggregationRows,
  params,
  lang,
  onUpdateTeam,
  onUpdateParams,
}) => {
  const t = TEXT[lang];

  const handleEmpLevelChange = (empIdx: number, compId: CompetencyId, val: number) => {
    const next = team.map((emp, idx) =>
      idx === empIdx
        ? { ...emp, levels: { ...emp.levels, [compId]: val } }
        : emp
    );
    onUpdateTeam(next);
  };

  const handleEmpAvailChange = (empIdx: number, compId: CompetencyId, val: number) => {
    const next = team.map((emp, idx) =>
      idx === empIdx
        ? { ...emp, availability: { ...emp.availability, [compId]: val } }
        : emp
    );
    onUpdateTeam(next);
  };

  const handleReqFteChange = (compId: CompetencyId, val: number) => {
    onUpdateParams({
      requiredFte: { ...params.requiredFte, [compId]: val },
    });
  };

  return (
    <section id="team" className="pt-8 border-t border-slate-200 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">{t.teamSectionTitle}</h2>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">{t.teamSectionSubtitle}</p>
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg px-3 py-2 cursor-pointer shrink-0">
          <input
            type="checkbox"
            checked={params.useFteExtension}
            onChange={(e) => onUpdateParams({ useFteExtension: e.target.checked })}
            className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
          />
          <span>
            {lang === 'ru'
              ? 'Учитывать загрузку в FTE'
              : 'Include FTE workload'}
          </span>
        </label>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-baseline justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              {lang === 'ru' ? 'Текущие пробелы команды' : 'Current Team Skill Gaps'}
            </h3>
            <span className="text-xs font-mono-tabular text-slate-500">
              G = {teamAnalysis.totalDeficit.toFixed(2)} ·{' '}
              {(teamAnalysis.teamCoverage * 100).toFixed(1)}%
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-medium">
                    {lang === 'ru' ? 'Навык' : 'Skill'}
                  </th>
                  <th className="py-2 px-2 font-medium text-right">
                    {lang === 'ru' ? 'План' : 'Need'}
                  </th>
                  <th className="py-2 px-2 font-medium text-right">
                    {lang === 'ru' ? 'Факт' : 'Team'}
                  </th>
                  <th className="py-2 px-2 font-medium text-right">
                    {lang === 'ru' ? 'Дефицит' : 'Gap'}
                  </th>
                  <th className="py-2 px-2 font-medium text-right">
                    {lang === 'ru' ? 'Приоритет' : 'Weight'}
                  </th>
                  {params.useFteExtension && (
                    <>
                      <th className="py-2 px-2 font-medium text-right">FTE</th>
                      <th className="py-2 pl-2 font-medium text-right">
                        {lang === 'ru' ? 'Нехватка' : 'Shortage'}
                      </th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono-tabular">
                {teamAnalysis.rows.map((row) => {
                  const comp = competencies.find((c) => c.id === row.competencyId)!;
                  return (
                    <tr key={row.competencyId}>
                      <td className="py-2.5 pr-3 font-sans">
                        <div className="font-medium text-slate-900">{comp.id}</div>
                        <div className="text-[11px] text-slate-500">
                          {lang === 'ru' ? comp.nameRu : comp.nameEn}
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-right text-slate-700">
                        {row.requiredLevel.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-2 text-right text-slate-700">
                        {row.teamLevel.toFixed(2)}
                      </td>
                      <td
                        className={`py-2.5 px-2 text-right font-semibold ${
                          row.deficit > 0 ? 'text-amber-700' : 'text-emerald-700'
                        }`}
                      >
                        {row.deficit.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-2 text-right text-slate-600">
                        {(row.weight * 100).toFixed(0)}%
                      </td>
                      {params.useFteExtension && (
                        <>
                          <td className="py-2.5 px-2 text-right">
                            <input
                              type="number"
                              min={0}
                              max={5}
                              step={0.25}
                              value={row.requiredFte}
                              onChange={(e) =>
                                handleReqFteChange(
                                  row.competencyId,
                                  Math.max(0, parseFloat(e.target.value) || 0)
                                )
                              }
                              className="w-14 text-right border border-slate-200 rounded px-1 py-0.5 text-xs bg-white"
                            />
                          </td>
                          <td
                            className={`py-2.5 pl-2 text-right font-semibold ${
                              row.fteDeficit > 0 ? 'text-rose-700' : 'text-emerald-700'
                            }`}
                          >
                            {row.fteDeficit.toFixed(2)}
                          </td>
                        </>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="pt-3 border-t border-slate-100 space-y-3">
            <div className="text-xs font-medium text-slate-700">
              {lang === 'ru' ? 'Текущие специалисты' : 'Current Team Members'}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {team.map((emp, empIdx) => (
                <div
                  key={emp.id}
                  className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-2"
                >
                  <div className="text-xs font-semibold text-slate-900">
                    {lang === 'ru' ? emp.nameRu : emp.nameEn} ·{' '}
                    <span className="font-normal text-slate-500">
                      {lang === 'ru' ? emp.roleRu : emp.roleEn}
                    </span>
                  </div>
                  {competencies.map((comp) => (
                    <div
                      key={comp.id}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="font-mono-tabular text-slate-600 w-10">
                        {comp.id}
                      </span>
                      <select
                        value={Number((emp.levels[comp.id] ?? 0).toFixed(4))}
                        onChange={(e) =>
                          handleEmpLevelChange(
                            empIdx,
                            comp.id,
                            parseFloat(e.target.value)
                          )
                        }
                        className="flex-1 text-xs border border-slate-200 rounded px-1.5 py-1 bg-white text-slate-800"
                      >
                        {LEVELS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={Number(opt.value.toFixed(4))}>
                            {lang === 'ru' ? opt.labelRu : opt.labelEn}
                          </option>
                        ))}
                      </select>
                      {params.useFteExtension && (
                        <input
                          type="number"
                          min={0}
                          max={1}
                          step={0.1}
                          title="Доля времени (FTE)"
                          value={emp.availability[comp.id] ?? 0}
                          onChange={(e) =>
                            handleEmpAvailChange(
                              empIdx,
                              comp.id,
                              Math.min(1, Math.max(0, parseFloat(e.target.value) || 0))
                            )
                          }
                          className="w-14 text-right font-mono-tabular border border-slate-200 rounded px-1 py-1 bg-white text-xs"
                        />
                      )}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              {lang === 'ru'
                ? 'Сравнение моделей оценки команды'
                : 'Team Aggregation Comparison'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {lang === 'ru'
                ? 'Нажмите на строку, чтобы применить правило ко всему отбору.'
                : 'Click any row to switch the active team aggregation rule.'}
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-medium">
                    {lang === 'ru' ? 'Модель' : 'Model'}
                  </th>
                  <th className="py-2 px-2 font-medium text-right">
                    {lang === 'ru' ? 'Дефицит' : 'Deficit'}
                  </th>
                  <th className="py-2 px-2 font-medium text-right">
                    {lang === 'ru' ? 'Покрытие' : 'Cov.'}
                  </th>
                  {aggregationRows[0]?.closures.map((c) => (
                    <th key={c.candidateId} className="py-2 px-2 font-medium text-right">
                      Δ_{c.candidateId}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono-tabular">
                {aggregationRows.map((row) => {
                  const isActive = row.rule === params.aggregationRule;
                  return (
                    <tr
                      key={row.rule}
                      onClick={() => onUpdateParams({ aggregationRule: row.rule })}
                      className={`cursor-pointer transition-colors ${
                        isActive ? 'bg-sky-50/70' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-2.5 pr-3 font-sans">
                        <span
                          className={`font-medium ${
                            isActive ? 'text-sky-800' : 'text-slate-900'
                          }`}
                        >
                          {lang === 'ru' ? row.labelRu : row.labelEn}
                        </span>
                      </td>
                      <td className="py-2.5 px-2 text-right font-semibold text-slate-800">
                        {row.totalDeficit.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-2 text-right text-slate-700">
                        {(row.teamCoverage * 100).toFixed(1)}%
                      </td>
                      {row.closures.map((c) => (
                        <td
                          key={c.candidateId}
                          className={`py-2.5 px-2 text-right ${
                            c.candidateId === row.topCandidateId && c.delta > 0
                              ? 'font-semibold text-sky-700'
                              : 'text-slate-600'
                          }`}
                        >
                          {c.delta.toFixed(2)}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
};
