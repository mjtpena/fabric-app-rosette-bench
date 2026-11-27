import { PermissionError, RuleError, type DataStore } from '@x10/shared/data';
import type { Person } from '@x10/shared/identity';

import {
  limits,
  type Criterion,
  type Entry,
  type JudgePanel,
  type Schema,
  type Score,
  type Show,
  type ShowStatus,
} from '../model';
import { isRecused } from './rules';

export interface ShowData {
  show: Show | null;
  criteria: Criterion[];
  entries: Entry[];
  panel: JudgePanel[];
  scores: Score[];
}

export async function loadShowData(store: DataStore<Schema>): Promise<ShowData> {
  const [shows, criteria, entries, panel, scores] = await Promise.all([
    store.repo('Show').list(),
    store.repo('Criterion').list(),
    store.repo('Entry').list(),
    store.repo('JudgePanel').list(),
    store.repo('Score').list(),
  ]);
  const show = shows[0] ?? null;
  return {
    show,
    criteria: [...criteria].sort((a, b) => b.weight - a.weight || a.label.localeCompare(b.label)),
    entries: [...entries].sort((a, b) => a.entryNo - b.entryNo),
    panel: [...panel].sort((a, b) => a.judgeName.localeCompare(b.judgeName)),
    scores,
  };
}

export async function saveJudgeScores(
  store: DataStore<Schema>,
  user: Person,
  entryId: string,
  valuesByCriterion: Record<string, number>,
): Promise<void> {
  const [entry, panel, criteria, existingScores] = await Promise.all([
    store.repo('Entry').get(entryId),
    store.repo('JudgePanel').list(),
    store.repo('Criterion').list(),
    store.repo('Score').list(),
  ]);

  if (!entry) throw new RuleError('Entry not found.');
  const judge = panel.find((j) => j.judgeSub === user.sub);
  if (!judge) {
    throw new PermissionError('You are not assigned to the judging panel for this show.');
  }
  if (isRecused(judge.team, entry.team)) {
    throw new PermissionError(
      `Recusal conflict: ${judge.judgeName} (${judge.team}) cannot score entry #${entry.entryNo} from team ${entry.team}.`,
    );
  }

  const scoreRepo = store.repo('Score');
  const now = new Date().toISOString();

  for (const c of criteria) {
    const raw = valuesByCriterion[c.id];
    if (raw === undefined || Number.isNaN(raw)) continue;
    const val = Math.round(raw);
    if (val < 0 || val > c.maxScore) {
      throw new RuleError(`${c.label} score must be between 0 and ${c.maxScore}.`);
    }
    const prev = existingScores.find(
      (s) => s.entryId === entryId && s.criterionId === c.id && s.judgeSub === user.sub,
    );
    if (prev) {
      await scoreRepo.update(prev.id, { value: val, createdAt: now });
    } else {
      await scoreRepo.create({
        entryId,
        criterionId: c.id,
        judgeSub: user.sub,
        judgeName: judge.judgeName,
        value: val,
        createdAt: now,
      });
    }
  }
}

export async function saveCriterion(
  store: DataStore<Schema>,
  user: Person,
  showId: string,
  input: { id?: string; label: string; weight: number; maxScore: number },
): Promise<Criterion> {
  if (user.isAdmin !== true) throw new PermissionError('Only the steward can edit the rubric.');
  const label = input.label.trim();
  if (label.length < limits.label.min || label.length > limits.label.max) {
    throw new RuleError(`Criterion label must be ${limits.label.min}–${limits.label.max} characters.`);
  }
  if (input.weight < 1 || input.weight > 10) throw new RuleError('Weight must be between 1 and 10.');
  if (input.maxScore < 1 || input.maxScore > 100) throw new RuleError('Max score must be between 1 and 100.');

  const repo = store.repo('Criterion');
  if (input.id) {
    return repo.update(input.id, { label, weight: Math.round(input.weight), maxScore: Math.round(input.maxScore) });
  }
  return repo.create({
    showId,
    label,
    weight: Math.round(input.weight),
    maxScore: Math.round(input.maxScore),
    stewardSub: user.sub,
  });
}

export async function deleteCriterion(store: DataStore<Schema>, user: Person, id: string): Promise<void> {
  if (user.isAdmin !== true) throw new PermissionError('Only the steward can remove criteria.');
  await store.repo('Criterion').remove(id);
}

export async function setShowStatus(
  store: DataStore<Schema>,
  user: Person,
  showId: string,
  status: ShowStatus,
): Promise<Show> {
  if (user.isAdmin !== true) throw new PermissionError('Only the steward can change show status.');
  return store.repo('Show').update(showId, { status });
}
