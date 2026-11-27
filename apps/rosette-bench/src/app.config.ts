/**
 * App configuration. No React imports here: tools/seed-fabric.mjs loads this file in Node to export seed rows.
 */
import type { Persona } from '@x10/shared/identity';
import type { AppConfig } from '@x10/shared/runtime';

import { defs, type Schema } from './model';
import { seed } from './seed';

export const personas: Persona[] = [
  { sub: 'demo-steward', name: 'Clara Lindqvist', email: 'clara@showguild.example', isAdmin: true, role: 'Steward' },
  { sub: 'demo-judge-1', name: 'Ingrid Solberg', email: 'ingrid@showguild.example', isAdmin: false, role: 'Judge (Nordic)' },
  { sub: 'demo-entrant', name: 'Maren Lind', email: 'maren@showguild.example', isAdmin: false, role: 'Entrant' },
];

export const config: AppConfig<Schema> = {
  appId: 'rosette-bench',
  title: 'Rosette Bench',
  tagline: 'Panel judging with z-normalisation, trimming & tiebreaks',
  accent: 'gold',
  // Custom 24x24 SVG paths: pleated rosette medallion + twin ribbon tails
  logoPaths: [
    'M12 3a6 6 0 1 0 0 12 6 6 0 0 0 0-12z',
    'M9 14l-2 7 3-2 2 2v-6',
    'M15 14l2 7-3-2-2 2v-6',
  ],
  defs,
  personas,
  seed,
  nav: [
    { to: '/', label: 'Table', end: true },
    { to: '/score', label: 'Score Sheet' },
    { to: '/rubric', label: 'Rubric Bench' },
    { to: '/panel', label: 'Panel' },
    { to: '/tiebreak', label: 'Tiebreak' },
    { to: '/ribbons', label: 'Ribbon Cut' },
    { to: '/about', label: 'About' },
  ],
};
