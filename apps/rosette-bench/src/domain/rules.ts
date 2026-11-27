import type { Criterion, Entry, EntryClass, JudgePanel, Score } from '../model';
import {
  MIN_ELIGIBLE_JUDGES,
  NORMALISE_MIN_ENTRIES,
  OUTLIER_SD,
  PLACE_RIBBONS,
  TIE_EPSILON,
  TRIM_MIN_JUDGES,
  type PlaceRibbon,
} from './config';

export interface JudgeEntryMark {
  judgeSub: string;
  judgeName: string;
  entryId: string;
  rawScore: number;
  normalisedScore: number;
  trimmed: boolean;
  recused: boolean;
  criteriaScores: Record<string, number>;
}

export interface JudgeStats {
  judgeSub: string;
  judgeName: string;
  team: string;
  entriesScored: number;
  mean: number;
  sd: number;
  zOffset: number;
  flag: 'harsh' | 'generous' | 'balanced';
  normalised: boolean;
}

export interface TiebreakTrace {
  entryA: { id: string; entryNo: number; title: string; finalScore: number };
  entryB: { id: string; entryNo: number; title: string; finalScore: number };
  scoreDiff: number;
  steps: Array<{ rule: string; detail: string; winnerId: string | null }>;
  winnerId: string;
}

export interface RankedEntry {
  entry: Entry;
  eligibleCount: number;
  underJudged: boolean;
  rawMean: number;
  finalScore: number;
  disagreementSd: number;
  trimmed: boolean;
  marks: JudgeEntryMark[];
  topCriterionScore: number;
  overallRank: number;
  rawRank: number;
  classRank: number;
  ribbon: PlaceRibbon | null;
  isClassWinner: boolean;
  isBestInShow: boolean;
}

export interface StandingsResult {
  ranked: RankedEntry[];
  judges: JudgeStats[];
  ties: TiebreakTrace[];
  panelMean: number;
  panelSd: number;
  bestInShowId: string | null;
}

export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

export function stdDev(values: number[]): number {
  if (values.length < 2) return 0;
  const m = mean(values);
  const variance = values.reduce((acc, v) => acc + (v - m) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

/** Rule 1: Weighted score out of 100 for one judge on one entry. */
export function weightedScore(
  criteria: Array<{ id: string; weight: number; maxScore: number }>,
  marksByCriterionId: Record<string, number>,
): number {
  const totalWeight = criteria.reduce((sum, c) => sum + c.weight, 0);
  if (totalWeight <= 0) return 0;
  let weightedSum = 0;
  for (const c of criteria) {
    const val = marksByCriterionId[c.id] ?? 0;
    const ratio = c.maxScore > 0 ? val / c.maxScore : 0;
    weightedSum += c.weight * ratio;
  }
  return round1((100 * weightedSum) / totalWeight);
}

/** Rule 3: Trimmed mean when at least TRIM_MIN_JUDGES scores exist. */
export function trimmedMean(values: number[]): { value: number; trimmed: boolean; droppedIndices: number[] } {
  if (values.length === 0) return { value: 0, trimmed: false, droppedIndices: [] };
  if (values.length < TRIM_MIN_JUDGES) {
    return { value: round1(mean(values)), trimmed: false, droppedIndices: [] };
  }
  const indexed = values.map((v, idx) => ({ v, idx })).sort((a, b) => a.v - b.v);
  const lowIdx = indexed[0].idx;
  const highIdx = indexed[indexed.length - 1].idx;
  const kept = indexed.slice(1, -1).map((x) => x.v);
  return {
    value: round1(mean(kept)),
    trimmed: true,
    droppedIndices: [lowIdx, highIdx],
  };
}

/** Rule 4: Recusal check — judge cannot score an entry from their own team. */
export function isRecused(judgeTeam: string, entryTeam: string): boolean {
  const j = judgeTeam.trim().toLowerCase();
  const e = entryTeam.trim().toLowerCase();
  return j.length > 0 && j === e;
}

export interface RawJudgeScore {
  judgeSub: string;
  entryId: string;
  rawScore: number;
}

/**
 * Rule 2: Pure judge normalisation.
 * A judge with >= NORMALISE_MIN_ENTRIES entries has their scores z-normalised onto the panel mean & SD.
 * Judges with fewer entries keep their raw scores.
 */
export function normalise(rawScores: RawJudgeScore[]): {
  normalisedByKey: Map<string, number>;
  panelMean: number;
  panelSd: number;
  judgeStats: Map<string, { count: number; mean: number; sd: number; zOffset: number; flag: 'harsh' | 'generous' | 'balanced'; normalised: boolean }>;
} {
  const allVals = rawScores.map((r) => r.rawScore);
  const panelMean = mean(allVals);
  const panelSd = stdDev(allVals);

  const byJudge = new Map<string, RawJudgeScore[]>();
  for (const r of rawScores) {
    const list = byJudge.get(r.judgeSub) ?? [];
    list.push(r);
    byJudge.set(r.judgeSub, list);
  }

  // Compute SD of judge means to detect harsh/generous judges > OUTLIER_SD from panel mean
  const judgeMeans: number[] = [];
  for (const list of byJudge.values()) {
    if (list.length > 0) judgeMeans.push(mean(list.map((x) => x.rawScore)));
  }
  const judgeMeanSd = stdDev(judgeMeans);

  const normalisedByKey = new Map<string, number>();
  const judgeStats = new Map<
    string,
    { count: number; mean: number; sd: number; zOffset: number; flag: 'harsh' | 'generous' | 'balanced'; normalised: boolean }
  >();

  for (const [judgeSub, list] of byJudge.entries()) {
    const vals = list.map((x) => x.rawScore);
    const jMean = mean(vals);
    const jSd = stdDev(vals);
    const canNorm = list.length >= NORMALISE_MIN_ENTRIES;
    const zOffset = judgeMeanSd > 0.001 ? (jMean - panelMean) / judgeMeanSd : 0;

    let flag: 'harsh' | 'generous' | 'balanced' = 'balanced';
    if (zOffset <= -OUTLIER_SD) flag = 'harsh';
    else if (zOffset >= OUTLIER_SD) flag = 'generous';

    judgeStats.set(judgeSub, {
      count: list.length,
      mean: round1(jMean),
      sd: round1(jSd),
      zOffset: round1(zOffset),
      flag,
      normalised: canNorm,
    });

    for (const item of list) {
      let norm = item.rawScore;
      if (canNorm) {
        if (jSd > 0.001 && panelSd > 0.001) {
          norm = panelMean + ((item.rawScore - jMean) / jSd) * panelSd;
        } else {
          norm = panelMean + (item.rawScore - jMean);
        }
        norm = Math.max(0, Math.min(100, norm));
      }
      normalisedByKey.set(`${judgeSub}::${item.entryId}`, round1(norm));
    }
  }

  return { normalisedByKey, panelMean: round1(panelMean), panelSd: round1(panelSd), judgeStats };
}

/** Rule 5: Compute full standings, placings, ribbons, class winners, best in show, and tiebreak traces. */
export function computeStandings(
  entries: Entry[],
  criteria: Criterion[],
  panel: JudgePanel[],
  scores: Score[],
): StandingsResult {
  const judgeBySub = new Map(panel.map((j) => [j.judgeSub, j]));
  const entryById = new Map(entries.map((e) => [e.id, e]));

  // Group scores by judgeSub::entryId -> { criterionId: value }
  const scoreGrid = new Map<string, Record<string, number>>();
  for (const s of scores) {
    const entry = entryById.get(s.entryId);
    const judge = judgeBySub.get(s.judgeSub);
    if (!entry || !judge) continue;
    if (isRecused(judge.team, entry.team)) continue; // Ignore any recused score
    const key = `${s.judgeSub}::${s.entryId}`;
    const cell = scoreGrid.get(key) ?? {};
    cell[s.criterionId] = s.value;
    scoreGrid.set(key, cell);
  }

  // Compute raw weighted scores for complete judge-entry pairs
  const rawList: RawJudgeScore[] = [];
  for (const [key, cell] of scoreGrid.entries()) {
    const [judgeSub, entryId] = key.split('::');
    const raw = weightedScore(criteria, cell);
    rawList.push({ judgeSub, entryId, rawScore: raw });
  }

  const { normalisedByKey, panelMean, panelSd, judgeStats } = normalise(rawList);

  // Highest-weighted criterion for tie-break step 1
  const topCriterion = [...criteria].sort((a, b) => b.weight - a.weight || a.label.localeCompare(b.label))[0];

  // Build per-entry aggregates
  const preliminary: RankedEntry[] = entries.map((entry) => {
    const entryMarks: JudgeEntryMark[] = [];
    for (const judge of panel) {
      const recused = isRecused(judge.team, entry.team);
      const key = `${judge.judgeSub}::${entry.id}`;
      const cell = scoreGrid.get(key);
      if (recused) {
        entryMarks.push({
          judgeSub: judge.judgeSub,
          judgeName: judge.judgeName,
          entryId: entry.id,
          rawScore: 0,
          normalisedScore: 0,
          trimmed: false,
          recused: true,
          criteriaScores: {},
        });
        continue;
      }
      if (!cell) continue;
      const raw = weightedScore(criteria, cell);
      const norm = normalisedByKey.get(key) ?? raw;
      entryMarks.push({
        judgeSub: judge.judgeSub,
        judgeName: judge.judgeName,
        entryId: entry.id,
        rawScore: raw,
        normalisedScore: norm,
        trimmed: false,
        recused: false,
        criteriaScores: cell,
      });
    }

    const eligibleMarks = entryMarks.filter((m) => !m.recused);
    const rawVals = eligibleMarks.map((m) => m.rawScore);
    const normVals = eligibleMarks.map((m) => m.normalisedScore);
    const trimRes = trimmedMean(normVals);

    for (const idx of trimRes.droppedIndices) {
      if (eligibleMarks[idx]) eligibleMarks[idx].trimmed = true;
    }

    const topCritVals = topCriterion
      ? eligibleMarks.map((m) => {
          const v = m.criteriaScores[topCriterion.id] ?? 0;
          return topCriterion.maxScore > 0 ? (v / topCriterion.maxScore) * 100 : 0;
        })
      : [];

    return {
      entry,
      eligibleCount: eligibleMarks.length,
      underJudged: eligibleMarks.length < MIN_ELIGIBLE_JUDGES,
      rawMean: round1(mean(rawVals)),
      finalScore: trimRes.value,
      disagreementSd: round1(stdDev(normVals)),
      trimmed: trimRes.trimmed,
      marks: entryMarks,
      topCriterionScore: round1(mean(topCritVals)),
      overallRank: 0,
      rawRank: 0,
      classRank: 0,
      ribbon: null,
      isClassWinner: false,
      isBestInShow: false,
    };
  });

  // Compute raw rank for comparison (AC2)
  const byRaw = [...preliminary].sort(
    (a, b) => b.rawMean - a.rawMean || a.entry.entryNo - b.entry.entryNo,
  );
  byRaw.forEach((item, idx) => {
    item.rawRank = idx + 1;
  });

  // Comparator implementing Rule 5
  const compareEntries = (a: RankedEntry, b: RankedEntry): number => {
    // Under-judged entries sort after fully-judged entries
    if (a.underJudged !== b.underJudged) return a.underJudged ? 1 : -1;
    const diff = b.finalScore - a.finalScore;
    if (Math.abs(diff) > TIE_EPSILON) return diff;
    // Tie-break 1: highest-weighted criterion
    if (b.topCriterionScore !== a.topCriterionScore) return b.topCriterionScore - a.topCriterionScore;
    // Tie-break 2: lower judge disagreement (SD)
    if (a.disagreementSd !== b.disagreementSd) return a.disagreementSd - b.disagreementSd;
    // Tie-break 3: earlier entryNo
    return a.entry.entryNo - b.entry.entryNo;
  };

  const ranked = [...preliminary].sort(compareEntries);
  ranked.forEach((item, idx) => {
    item.overallRank = idx + 1;
    if (!item.underJudged && idx < PLACE_RIBBONS.length) {
      item.ribbon = PLACE_RIBBONS[idx];
    }
  });

  // Class winners & Best in Show
  const classRanks = new Map<EntryClass, number>();
  let bestInShow: RankedEntry | null = null;
  for (const item of ranked) {
    const cls = item.entry.class;
    const nextRank = (classRanks.get(cls) ?? 0) + 1;
    classRanks.set(cls, nextRank);
    item.classRank = nextRank;
    if (nextRank === 1 && !item.underJudged) {
      item.isClassWinner = true;
      if (!bestInShow || item.finalScore > bestInShow.finalScore) {
        bestInShow = item;
      }
    }
  }
  if (bestInShow) bestInShow.isBestInShow = true;

  // Record explicit TiebreakTrace for any adjacent pair within TIE_EPSILON
  const ties: TiebreakTrace[] = [];
  for (let i = 0; i < ranked.length - 1; i++) {
    const a = ranked[i];
    const b = ranked[i + 1];
    if (a.underJudged || b.underJudged) continue;
    const diff = round1(Math.abs(a.finalScore - b.finalScore));
    if (diff <= TIE_EPSILON) {
      const steps: TiebreakTrace['steps'] = [];
      let winnerId: string | null = null;

      // Step 1: Highest-weighted criterion
      if (a.topCriterionScore !== b.topCriterionScore) {
        winnerId = a.topCriterionScore > b.topCriterionScore ? a.entry.id : b.entry.id;
        steps.push({
          rule: `1. Top criterion (${topCriterion?.label ?? 'Primary'})`,
          detail: `#${a.entry.entryNo} ${a.topCriterionScore}% vs #${b.entry.entryNo} ${b.topCriterionScore}%`,
          winnerId,
        });
      } else {
        steps.push({
          rule: `1. Top criterion (${topCriterion?.label ?? 'Primary'})`,
          detail: `Tied at ${a.topCriterionScore}%`,
          winnerId: null,
        });
      }

      // Step 2: Lower judge disagreement (SD)
      if (!winnerId) {
        if (a.disagreementSd !== b.disagreementSd) {
          winnerId = a.disagreementSd < b.disagreementSd ? a.entry.id : b.entry.id;
          steps.push({
            rule: '2. Lower judge disagreement (SD)',
            detail: `#${a.entry.entryNo} SD ${a.disagreementSd} vs #${b.entry.entryNo} SD ${b.disagreementSd}`,
            winnerId,
          });
        } else {
          steps.push({
            rule: '2. Lower judge disagreement (SD)',
            detail: `Tied at SD ${a.disagreementSd}`,
            winnerId: null,
          });
        }
      }

      // Step 3: Earlier entryNo
      if (!winnerId) {
        winnerId = a.entry.entryNo < b.entry.entryNo ? a.entry.id : b.entry.id;
        steps.push({
          rule: '3. Earlier entry number',
          detail: `#${a.entry.entryNo} vs #${b.entry.entryNo}`,
          winnerId,
        });
      }

      ties.push({
        entryA: { id: a.entry.id, entryNo: a.entry.entryNo, title: a.entry.title, finalScore: a.finalScore },
        entryB: { id: b.entry.id, entryNo: b.entry.entryNo, title: b.entry.title, finalScore: b.finalScore },
        scoreDiff: diff,
        steps,
        winnerId,
      });
    }
  }

  const judges: JudgeStats[] = panel.map((j) => {
    const st = judgeStats.get(j.judgeSub);
    return {
      judgeSub: j.judgeSub,
      judgeName: j.judgeName,
      team: j.team,
      entriesScored: st?.count ?? 0,
      mean: st?.mean ?? 0,
      sd: st?.sd ?? 0,
      zOffset: st?.zOffset ?? 0,
      flag: st?.flag ?? 'balanced',
      normalised: st?.normalised ?? false,
    };
  });

  return {
    ranked,
    judges,
    ties,
    panelMean,
    panelSd,
    bestInShowId: bestInShow?.entry.id ?? null,
  };
}
