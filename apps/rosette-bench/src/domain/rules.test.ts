import { describe, expect, it } from 'vitest';

import type { Criterion, Entry, JudgePanel, Score } from '../model';
import { computeStandings, isRecused, normalise, trimmedMean, weightedScore } from './rules';

describe('Rule 1: Weighted score', () => {
  it('AC1: marks 8, 6, 10 of 10 on weights 3, 2, 1 score 76.7', () => {
    const criteria = [
      { id: 'c1', weight: 3, maxScore: 10 },
      { id: 'c2', weight: 2, maxScore: 10 },
      { id: 'c3', weight: 1, maxScore: 10 },
    ];
    expect(weightedScore(criteria, { c1: 8, c2: 6, c3: 10 })).toBe(76.7);
  });
});

describe('Rule 2: Judge normalisation', () => {
  it('AC2: normalises judges with >= 5 entries and lifts an entry scored by a harsh judge', () => {
    // Harsh judge scores 5 entries around 55; Generous judge scores 5 entries around 85
    const raw = [
      { judgeSub: 'harsh', entryId: 'e1', rawScore: 68 },
      { judgeSub: 'harsh', entryId: 'e2', rawScore: 52 },
      { judgeSub: 'harsh', entryId: 'e3', rawScore: 50 },
      { judgeSub: 'harsh', entryId: 'e4', rawScore: 48 },
      { judgeSub: 'harsh', entryId: 'e5', rawScore: 46 },
      { judgeSub: 'gen', entryId: 'e1', rawScore: 80 },
      { judgeSub: 'gen', entryId: 'e2', rawScore: 92 },
      { judgeSub: 'gen', entryId: 'e3', rawScore: 86 },
      { judgeSub: 'gen', entryId: 'e4', rawScore: 84 },
      { judgeSub: 'gen', entryId: 'e5', rawScore: 82 },
    ];
    const res = normalise(raw);
    const e1HarshNorm = res.normalisedByKey.get('harsh::e1')!;
    expect(e1HarshNorm).toBeGreaterThan(68);
  });

  it('keeps raw scores for a judge with fewer than 5 entries', () => {
    const raw = [
      { judgeSub: 'short', entryId: 'e1', rawScore: 60 },
      { judgeSub: 'short', entryId: 'e2', rawScore: 70 },
    ];
    const res = normalise(raw);
    expect(res.normalisedByKey.get('short::e1')).toBe(60);
    expect(res.judgeStats.get('short')?.normalised).toBe(false);
  });
});

describe('Rule 3: Trimming', () => {
  it('AC3: five judges drop highest and lowest ([60, 70, 72, 75, 95] => 72.3); four judges do not trim', () => {
    const five = trimmedMean([60, 70, 72, 75, 95]);
    expect(five.trimmed).toBe(true);
    expect(five.value).toBe(72.3);

    const four = trimmedMean([60, 70, 75, 95]);
    expect(four.trimmed).toBe(false);
    expect(four.value).toBe(75);
  });
});

describe('Rule 4: Recusal & under-judged', () => {
  it('AC4: detects same-team recusal case-insensitively', () => {
    expect(isRecused('Nordic', 'nordic')).toBe(true);
    expect(isRecused('Nordic', 'Alpine')).toBe(false);
  });
});

describe('Rule 5: Placings & tiebreak order', () => {
  it('AC5: resolves ties within 0.5 by top criterion, then lower SD, then earlier entryNo', () => {
    const criteria: Criterion[] = [
      { id: 'c1', showId: 's1', label: 'Craft', weight: 3, maxScore: 10, stewardSub: 'st' },
      { id: 'c2', showId: 's1', label: 'Theme', weight: 1, maxScore: 10, stewardSub: 'st' },
    ];
    const panel: JudgePanel[] = [
      { id: 'j1', showId: 's1', judgeSub: 'j1', judgeName: 'J1', team: 'T1', stewardSub: 'st' },
      { id: 'j2', showId: 's1', judgeSub: 'j2', judgeName: 'J2', team: 'T2', stewardSub: 'st' },
      { id: 'j3', showId: 's1', judgeSub: 'j3', judgeName: 'J3', team: 'T3', stewardSub: 'st' },
    ];
    const entries: Entry[] = [
      { id: 'e1', showId: 's1', entryNo: 1, title: 'Alpha', class: 'hand_knit', team: 'X', entrantSub: 'u1', entrantName: 'U1', stewardSub: 'st' },
      { id: 'e2', showId: 's1', entryNo: 2, title: 'Beta', class: 'hand_knit', team: 'Y', entrantSub: 'u2', entrantName: 'U2', stewardSub: 'st' },
    ];
    // e1: Craft=8, Theme=10 => (24+10)/4 = 85.0
    // e2: Craft=9, Theme=7  => (27+7)/4  = 85.0 (same final score, higher Craft -> wins tiebreak!)
    const scores: Score[] = [];
    for (const j of panel) {
      scores.push(
        { id: `s-${j.judgeSub}-1-1`, entryId: 'e1', criterionId: 'c1', judgeSub: j.judgeSub, judgeName: j.judgeName, value: 8, createdAt: '2026-11-20T00:00:00Z' },
        { id: `s-${j.judgeSub}-1-2`, entryId: 'e1', criterionId: 'c2', judgeSub: j.judgeSub, judgeName: j.judgeName, value: 10, createdAt: '2026-11-20T00:00:00Z' },
        { id: `s-${j.judgeSub}-2-1`, entryId: 'e2', criterionId: 'c1', judgeSub: j.judgeSub, judgeName: j.judgeName, value: 9, createdAt: '2026-11-20T00:00:00Z' },
        { id: `s-${j.judgeSub}-2-2`, entryId: 'e2', criterionId: 'c2', judgeSub: j.judgeSub, judgeName: j.judgeName, value: 7, createdAt: '2026-11-20T00:00:00Z' },
      );
    }
    const res = computeStandings(entries, criteria, panel, scores);
    expect(res.ranked[0].entry.id).toBe('e2');
    expect(res.ties.length).toBe(1);
    expect(res.ties[0].winnerId).toBe('e2');
    expect(res.ties[0].steps[0].rule).toContain('Craft');
  });
});
