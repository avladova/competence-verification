import React from 'react';
import { SensitivitySummary } from '../model/types';
import { Lang, TEXT } from '../i18n/translations';
import { RefreshCw } from 'lucide-react';

interface SensitivityPanelProps {
  summary: SensitivitySummary;
  drawsCount: number;
  seed: number;
  lang: Lang;
  onChangeDraws: (draws: number) => void;
  onChangeSeed: (seed: number) => void;
}

export const SensitivityPanel: React.FC<SensitivityPanelProps> = ({
  summary,
  drawsCount,
  seed,
  lang,
  onChangeDraws,
  onChangeSeed,
}) => {
  const t = TEXT[lang];

  return (
    <section id="sensitivity" className="pt-8 border-t border-slate-200 pb-12 space-y-5">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">{t.sensitivityTitle}</h2>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">{t.sensitivitySubtitle}</p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg text-xs">
            {[5000, 20000].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => onChangeDraws(n)}
                className={`px-2.5 py-1 rounded-md font-mono-tabular transition-colors ${
                  drawsCount === n
                    ? 'bg-white text-slate-900 font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {n.toLocaleString('ru-RU')}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-1.5 text-xs text-slate-600">
            seed
            <input
              type="number"
              min={0}
              value={seed}
              onChange={(e) =>
                onChangeSeed(Math.max(0, Math.floor(Number(e.target.value) || 0)))
              }
              className="w-28 px-2 py-1 border border-slate-300 rounded-md font-mono-tabular"
            />
          </label>
          <button
            type="button"
            onClick={() => onChangeSeed(Math.floor(Math.random() * 1e9))}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{lang === 'ru' ? 'Новый seed' : 'Random seed'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-baseline justify-between mb-4">
            <h3 className="text-sm font-semibold text-slate-900">
              {lang === 'ru'
                ? `Сохранение лидера (${summary.baselineTopId || '—'})`
                : `Leader Stability (${summary.baselineTopId || '—'})`}
            </h3>
            <span className="text-xs font-mono-tabular text-slate-500">
              w(T1)∈[0.25, 0.75] · w(T2)∈[0.50, 0.95]
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-medium">
                    {lang === 'ru' ? 'Сценарий проверки' : 'Stress Test'}
                  </th>
                  <th className="py-2 px-3 font-medium text-right">
                    {lang === 'ru' ? 'Устойчивость' : 'Preserved'}
                  </th>
                  <th className="py-2 pl-3 font-medium w-44">
                    {lang === 'ru' ? 'Шкала' : 'Share'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="py-3 pr-3 text-slate-800 font-medium">
                    {lang === 'ru'
                      ? `Сетка весов (${summary.gridTotal} комбинаций)`
                      : `Weight grid (${summary.gridTotal} combos)`}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-tabular font-semibold text-slate-900">
                    {summary.gridPreserved}/{summary.gridTotal} ({summary.gridPct.toFixed(1)}%)
                  </td>
                  <td className="py-3 pl-3">
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-sky-600 rounded-full"
                        style={{ width: `${summary.gridPct}%` }}
                      />
                    </div>
                  </td>
                </tr>

                {summary.mcResults.map((row) => (
                  <tr key={row.p}>
                    <td className="py-3 pr-3 text-slate-700">
                      {lang === 'ru'
                        ? `Сдвиг уровня в резюме ±1/3 (вероятность ${(row.p * 100).toFixed(0)}%)`
                        : `Claim noise ±1/3 (probability ${(row.p * 100).toFixed(0)}%)`}
                    </td>
                    <td className="py-3 px-3 text-right font-mono-tabular font-semibold text-slate-900">
                      {row.preservedPct.toFixed(1)}%
                    </td>
                    <td className="py-3 pl-3">
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            row.preservedPct >= 90 ? 'bg-emerald-600' : 'bg-amber-500'
                          }`}
                          style={{ width: `${row.preservedPct}%` }}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">
            {lang === 'ru' ? 'Порог смены лидера' : 'Reversal Threshold'}
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            {lang === 'ru'
              ? 'Доверие к голому тексту резюме T0, при котором рейтинг переворачивается:'
              : 'Minimum weight for unverified resume text (T0) needed to flip the top candidate:'}
          </p>
          <div className="text-xl font-bold font-mono-tabular text-slate-900">
            {summary.t0ThresholdForReversal !== null
              ? `w(T0) ≥ ${summary.t0ThresholdForReversal.toFixed(2)}`
              : lang === 'ru'
              ? 'Не меняется'
              : 'Never flips'}
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            {lang === 'ru'
              ? 'Пока доверие к тексту резюме ниже веса портфолио и сертификатов, лидер по доказательствам сохраняет преимущество.'
              : 'As long as raw resume text carries less weight than verified artifacts, the evidence leader remains stable.'}
          </p>
        </div>
      </div>
    </section>
  );
};
