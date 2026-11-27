import type { EntityDefs } from '@x10/shared/data';
import { AppMarkerDef, PersonDef, type AppMarker, type Person } from '@x10/shared/identity';

export type ShowStatus = 'open' | 'judging' | 'published';
export type EntryClass = 'hand_knit' | 'customised' | 'group' | 'light_up';

export const limits = {
  name: { min: 3, max: 80 },
  label: { min: 2, max: 40 },
  team: { max: 40 },
  personName: { max: 100 },
} as const;

export interface Show {
  id: string;
  name: string;
  status: ShowStatus;
  stewardSub: string;
  stewardName: string;
}

export interface Criterion {
  id: string;
  showId: string;
  label: string;
  weight: number;
  maxScore: number;
  stewardSub: string;
}

export interface Entry {
  id: string;
  showId: string;
  entryNo: number;
  title: string;
  class: EntryClass;
  team: string;
  entrantSub: string;
  entrantName: string;
  stewardSub: string;
}

export interface JudgePanel {
  id: string;
  showId: string;
  judgeSub: string;
  judgeName: string;
  team: string;
  stewardSub: string;
}

export interface Score {
  id: string;
  entryId: string;
  criterionId: string;
  judgeSub: string;
  judgeName: string;
  value: number;
  createdAt: string;
}

export type Schema = {
  Person: Person;
  AppMarker: AppMarker;
  Show: Show;
  Criterion: Criterion;
  Entry: Entry;
  JudgePanel: JudgePanel;
  Score: Score;
};

export const defs: EntityDefs<Schema> = {
  Person: PersonDef,
  AppMarker: AppMarkerDef,
  Show: {
    name: 'Show',
    fields: { id: 'uuid', name: 'text', status: 'set', stewardSub: 'text', stewardName: 'text' },
  },
  Criterion: {
    name: 'Criterion',
    fields: { id: 'uuid', showId: 'uuid', label: 'text', weight: 'int', maxScore: 'int', stewardSub: 'text' },
  },
  Entry: {
    name: 'Entry',
    fields: {
      id: 'uuid',
      showId: 'uuid',
      entryNo: 'int',
      title: 'text',
      class: 'set',
      team: 'text',
      entrantSub: 'text',
      entrantName: 'text',
      stewardSub: 'text',
    },
  },
  JudgePanel: {
    name: 'JudgePanel',
    fields: { id: 'uuid', showId: 'uuid', judgeSub: 'text', judgeName: 'text', team: 'text', stewardSub: 'text' },
  },
  Score: {
    name: 'Score',
    fields: {
      id: 'uuid',
      entryId: 'uuid',
      criterionId: 'uuid',
      judgeSub: 'text',
      judgeName: 'text',
      value: 'int',
      createdAt: 'date',
    },
  },
};
