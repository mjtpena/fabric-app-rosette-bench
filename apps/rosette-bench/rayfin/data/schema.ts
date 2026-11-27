import { AppMarker } from './AppMarker.js';
import { Criterion } from './Criterion.js';
import { Entry } from './Entry.js';
import { JudgePanel } from './JudgePanel.js';
import { Person } from './Person.js';
import { Score } from './Score.js';
import { Show } from './Show.js';

export type AppSchema = {
  Person: Person;
  AppMarker: AppMarker;
  Show: Show;
  Criterion: Criterion;
  Entry: Entry;
  JudgePanel: JudgePanel;
  Score: Score;
};

export const schema = [Person, AppMarker, Show, Criterion, Entry, JudgePanel, Score];
