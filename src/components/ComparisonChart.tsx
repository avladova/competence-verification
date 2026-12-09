import React, { useState } from 'react';
import { CandidateMetrics } from '../model/types';
import { Lang, TEXT } from '../i18n/translations';

interface ComparisonChartProps {
  metrics: CandidateMetrics[];
  lang: Lang;
}

export const ComparisonChart: React.FC<ComparisonChartProps> = ({ metrics, lang }) => {
  const t = TEXT[lang];
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const width = 680;
  const height = 270;
  const padLeft = 44;
  const padRight = 20;
  const padTop = 26;
  const padBottom = 46;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const yTicks = [0, 0.2, 0.4, 0.6, 0.8, 1.0];
  const count = Math.max(1, metrics.length);
  const groupW = plotW / count;
  const barW = Math.min(30, Math.max(14, (groupW - 28) / 3));
  const barGap = 4;

  const yPos = (val: number) => padTop + plotH * (1 - Math.min(1.05, Math.max(0, val)));

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5">
      <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2 mb-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">{t.chartTitle}</h2>
          <p className="text-xs text-slate-500 mt-0.5">{t.chartSubtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 shrink-0">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-slate-400 inline-block" />
            {t.legendKeyword}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-amber-500 inline-block" />
            {t.legendGamma}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-sky-600 inline-block" />
            {t.legendDelta}
          </span>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[480px] h-auto select-none"
          role="img"
          aria-label={t.chartTitle}
        >
          {/* Horizontal grid lines */}
          {yTicks.map((tick) => {
            const y = yPos(tick);
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke={tick === 0 ? '#cbd5e1' : '#f1f5f9'}
                  strokeWidth={1}
                />
                <text
                  x={padLeft - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  className="fill-slate-400 text-[10px] font-mono-tabular"
                >
                  {tick.toFixed(1)}
                </text>
              </g>
            );
          })}

          {/* Candidate groups */}
          {metrics.map((m, idx) => {
            const cx = padLeft + groupW * idx + groupW / 2;
            const totalBarsW = barW * 3 + barGap * 2;
            const x0 = cx - totalBarsW / 2;
            const isHovered = hoveredId === m.candidate.id;

            const bars = [
              { key: 'kw', val: m.keywordCoverage, color: '#94a3b8' },
              { key: 'gamma', val: Math.max(0, m.overstatementGap), color: '#f59e0b' },
              { key: 'delta', val: Math.max(0, m.deficitClosure), color: '#0284c7' },
            ];

            return (
              <g
                key={m.candidate.id}
                onMouseEnter={() => setHoveredId(m.candidate.id)}
                onMouseLeave={() => setHoveredId(null)}
                className="cursor-pointer"
              >
                {isHovered && (
                  <rect
                    x={padLeft + groupW * idx + 6}
                    y={padTop - 8}
                    width={groupW - 12}
                    height={plotH + 14}
                    rx={6}
                    fill="#f8fafc"
                    stroke="#e2e8f0"
                    strokeWidth={1}
                  />
                )}

                {bars.map((b, bIdx) => {
                  const bx = x0 + bIdx * (barW + barGap);
                  const by = yPos(b.val);
                  const bh = Math.max(1.5, yPos(0) - by);
                  return (
                    <g key={b.key}>
                      <rect
                        x={bx}
                        y={by}
                        width={barW}
                        height={bh}
                        rx={3}
                        fill={b.color}
                        opacity={hoveredId && !isHovered ? 0.55 : 1}
                        className="transition-opacity duration-150"
                      />
                      <text
                        x={bx + barW / 2}
                        y={by - 5}
                        textAnchor="middle"
                        className="fill-slate-700 text-[10px] font-mono-tabular font-medium"
                      >
                        {b.val.toFixed(2)}
                      </text>
                    </g>
                  );
                })}

                <text
                  x={cx}
                  y={height - 20}
                  textAnchor="middle"
                  className="fill-slate-900 text-[11px] font-semibold"
                >
                  {lang === 'ru' ? m.candidate.labelRu : m.candidate.labelEn}
                </text>
                <text
                  x={cx}
                  y={height - 7}
                  textAnchor="middle"
                  className="fill-slate-500 text-[9.5px]"
                >
                  {lang === 'ru'
                    ? `#${m.evidenceRank} по Δ · #${m.keywordRank} по ключ. сл.`
                    : `#${m.evidenceRank} by Δ · #${m.keywordRank} by keywords`}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
