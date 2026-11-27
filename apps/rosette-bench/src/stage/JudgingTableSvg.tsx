import { useId } from 'react';
import { useThemeColors } from '@x10/shared/ui';

import type { EntryClass, JudgePanel } from '../model';
import type { PlaceRibbon } from '../domain/config';
import type { RankedEntry } from '../domain/rules';

export type TableLens = 'score' | 'disagreement' | 'criterion' | 'class' | 'judge';

export interface JudgingTableProps {
  ranked: RankedEntry[];
  panel: JudgePanel[];
  lens: TableLens;
  focusedEntryId: string | null;
  focusedJudgeSub: string | null;
  onSelectEntry: (entryId: string) => void;
}

const RIBBON_FILL: Record<PlaceRibbon, string> = {
  blue: '#2563eb',
  red: '#dc2626',
  yellow: '#d97706',
  white: '#e2e8f0',
};

const CLASS_RING: Record<EntryClass, string> = {
  hand_knit: '#b45309',
  customised: '#0369a1',
  group: '#6d28d9',
  light_up: '#0f766e',
};

export function JudgingTableSvg({
  ranked,
  panel,
  lens,
  focusedEntryId,
  focusedJudgeSub,
  onSelectEntry,
}: JudgingTableProps) {
  const uid = useId().replace(/:/g, '');
  const colors = useThemeColors();
  const isDark = colors.dark;

  // Overhead judging table palette (warm linen runner on walnut table)
  const tableBg = isDark ? '#1e1b18' : '#efe9df';
  const tableBorder = isDark ? '#3a332b' : '#d5cab8';
  const runnerBg = isDark ? '#27221d' : '#f8f4ec';
  const runnerStroke = isDark ? '#4a4035' : '#dfd4c2';
  const ink = isDark ? '#f1ede6' : '#26211c';
  const mutedInk = isDark ? '#a89f93' : '#6c6257';
  const goldAccent = colors.accent[8] ?? '#c28f2c';

  const cols = 6;
  const cellW = 122;
  const cellH = 148;
  const startX = 78;
  const startY = 86;

  return (
    <div
      className="w-full h-full flex items-center justify-center select-none overflow-hidden"
      data-testid="judging-table-stage"
      data-lens={lens}
    >
      <svg
        viewBox="0 0 820 510"
        className="w-full h-full max-w-[980px] max-h-[650px]"
        role="img"
        aria-label={`Judging table with ${ranked.length} rosette place settings`}
      >
        <defs>
          <filter id={`rosette-shadow-${uid}`} x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="2" stdDeviation="2.2" floodOpacity={isDark ? '0.45' : '0.18'} />
          </filter>
        </defs>

        {/* Judging table top */}
        <rect
          x="14"
          y="14"
          width="792"
          height="482"
          rx="18"
          fill={tableBg}
          stroke={tableBorder}
          strokeWidth="1.5"
        />

        {/* Linen table runner */}
        <rect
          x="32"
          y="30"
          width="756"
          height="450"
          rx="10"
          fill={runnerBg}
          stroke={runnerStroke}
          strokeWidth="1"
          strokeDasharray="4 4"
        />

        {/* Place settings */}
        {ranked.map((item, idx) => {
          const col = idx % cols;
          const row = Math.floor(idx / cols);
          const cx = startX + col * cellW;
          const cy = startY + row * cellH;
          const isFocused = item.entry.id === focusedEntryId;

          const eligibleMarks = item.marks.filter((m) => !m.recused);
          const pleatCount = Math.max(panel.length, 3);
          const stepAngle = (Math.PI * 2) / pleatCount;

          // Ribbon colour if placed
          const ribbonColor = item.ribbon ? RIBBON_FILL[item.ribbon] : null;

          // Determine medallion ring colour by lens
          const ringColor =
            lens === 'class'
              ? CLASS_RING[item.entry.class]
              : lens === 'disagreement'
                ? item.disagreementSd > 8
                  ? colors.bad
                  : item.disagreementSd > 4.5
                    ? colors.warn
                    : colors.ok
                : item.underJudged
                  ? colors.warn
                  : goldAccent;

          return (
            <g
              key={item.entry.id}
              transform={`translate(${cx}, ${cy})`}
              onClick={() => onSelectEntry(item.entry.id)}
              className="cursor-pointer"
              data-testid={`rosette-${item.entry.entryNo}`}
            >
              {/* Subtle place mat circle */}
              <circle
                cx="0"
                cy="0"
                r="48"
                fill={isFocused ? (isDark ? 'rgba(212,163,60,0.14)' : 'rgba(194,143,44,0.12)') : 'none'}
                stroke={isFocused ? goldAccent : runnerStroke}
                strokeWidth={isFocused ? '1.8' : '0.8'}
                strokeDasharray={item.underJudged ? '3 3' : undefined}
              />

              {/* Ribbon tails (behind rosette) */}
              {ribbonColor && (
                <g opacity="0.9">
                  <polygon
                    points="-11,16 -20,56 -10,49 -2,58 0,18"
                    fill={ribbonColor}
                    stroke={isDark ? '#1c1917' : '#ffffff'}
                    strokeWidth="0.6"
                  />
                  <polygon
                    points="11,16 20,56 10,49 2,58 0,18"
                    fill={ribbonColor}
                    stroke={isDark ? '#1c1917' : '#ffffff'}
                    strokeWidth="0.6"
                  />
                </g>
              )}

              {/* Radial pleated petals — one per judge on panel */}
              <g filter={`url(#rosette-shadow-${uid})`}>
                {panel.map((judge, jIdx) => {
                  const mark = item.marks.find((m) => m.judgeSub === judge.judgeSub);
                  const angle = -Math.PI / 2 + jIdx * stepAngle;
                  const halfSpread = stepAngle * 0.42;

                  const isRecusedMark = mark?.recused ?? false;
                  const scoreVal = mark && !isRecusedMark ? mark.normalisedScore : 0;
                  // Scale pleat length from 18px to 44px based on normalised score (40..100)
                  const radius = isRecusedMark || !mark ? 18 : 18 + Math.max(0, Math.min(100, scoreVal)) * 0.27;

                  const x1 = Math.cos(angle - halfSpread) * 16;
                  const y1 = Math.sin(angle - halfSpread) * 16;
                  const xTip = Math.cos(angle) * radius;
                  const yTip = Math.sin(angle) * radius;
                  const x2 = Math.cos(angle + halfSpread) * 16;
                  const y2 = Math.sin(angle + halfSpread) * 16;

                  const isJudgeHighlighted = lens === 'judge' && focusedJudgeSub === judge.judgeSub;
                  const dimmed = lens === 'judge' && focusedJudgeSub && !isJudgeHighlighted;

                  const fill = isRecusedMark
                    ? 'none'
                    : mark?.trimmed
                      ? isDark
                        ? '#44403c'
                        : '#d6d3d1'
                      : isJudgeHighlighted
                        ? colors.info
                        : ringColor;

                  return (
                    <path
                      key={judge.judgeSub}
                      d={`M 0 0 L ${x1.toFixed(1)} ${y1.toFixed(1)} L ${xTip.toFixed(1)} ${yTip.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)} Z`}
                      fill={fill}
                      fillOpacity={dimmed ? 0.14 : mark?.trimmed ? 0.35 : 0.78}
                      stroke={isDark ? '#1c1917' : '#ffffff'}
                      strokeWidth="0.9"
                      strokeDasharray={isRecusedMark ? '2 2' : undefined}
                    />
                  );
                })}
              </g>

              {/* Centre medallion */}
              <circle
                cx="0"
                cy="0"
                r="16.5"
                fill={isDark ? '#292524' : '#ffffff'}
                stroke={ringColor}
                strokeWidth="2"
              />
              <text
                x="0"
                y="3.5"
                textAnchor="middle"
                fontSize="10"
                fontWeight="700"
                fontFamily="var(--font-mono, monospace)"
                fill={ink}
              >
                {item.entry.entryNo}
              </text>

              {/* Score & status caption under place setting */}
              <text
                x="0"
                y="64"
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="600"
                fontFamily="var(--font-mono, monospace)"
                fill={item.underJudged ? colors.warn : ink}
              >
                {item.underJudged
                  ? `Under-judged (${eligibleMarks.length})`
                  : lens === 'disagreement'
                    ? `SD ${item.disagreementSd.toFixed(1)}`
                    : lens === 'criterion'
                      ? `Top ${item.topCriterionScore}%`
                      : `${item.finalScore.toFixed(1)}`}
              </text>
              <text x="0" y="75" textAnchor="middle" fontSize="8" fill={mutedInk}>
                {item.entry.title.length > 17 ? `${item.entry.title.slice(0, 16)}…` : item.entry.title}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
