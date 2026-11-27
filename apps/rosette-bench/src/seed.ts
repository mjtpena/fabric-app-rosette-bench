import type { DataStore } from '@x10/shared/data';
import type { SeedContext } from '@x10/shared/runtime';

import type { EntryClass, Schema } from './model';

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export async function seed(store: DataStore<Schema>, ctx: SeedContext): Promise<void> {
  const rand = mulberry32(20261202);
  const nowIso = ctx.now.toISOString();
  const steward = { sub: 'demo-steward', name: 'Clara Lindqvist' };

  const show = await store.repo('Show').create({
    name: 'Winter Wool & Knitwear Show',
    status: 'judging',
    stewardSub: steward.sub,
    stewardName: steward.name,
  });

  // 4 criteria
  const critDefs = [
    { label: 'Craft & Tension', weight: 3, maxScore: 10 },
    { label: 'Design & Motif', weight: 2, maxScore: 10 },
    { label: 'Fit & Finishing', weight: 2, maxScore: 10 },
    { label: 'Winter Spirit', weight: 1, maxScore: 10 },
  ];
  const criteria = [];
  for (const c of critDefs) {
    criteria.push(
      await store.repo('Criterion').create({
        showId: show.id,
        label: c.label,
        weight: c.weight,
        maxScore: c.maxScore,
        stewardSub: steward.sub,
      }),
    );
  }

  // 5 judges: j1 (balanced, team Nordic — recused on Nordic entries), j2 (harsh), j3 (generous), j4 & j5 (balanced)
  const judgeDefs = [
    { sub: 'demo-judge-1', name: 'Ingrid Solberg', team: 'Nordic', bias: 0.0 },
    { sub: 'demo-judge-2', name: 'Bram Vermeer', team: 'Lowlands', bias: -2.2 }, // Harsh
    { sub: 'demo-judge-3', name: 'Nadia Okafor', team: 'Harbour', bias: 1.8 }, // Generous
    { sub: 'demo-judge-4', name: 'Tomasz Nowak', team: 'Timber', bias: 0.1 },
    { sub: 'demo-judge-5', name: 'Hana Sato', team: 'Alpine', bias: -0.1 },
  ];
  for (const j of judgeDefs) {
    await store.repo('JudgePanel').create({
      showId: show.id,
      judgeSub: j.sub,
      judgeName: j.name,
      team: j.team,
      stewardSub: steward.sub,
    });
  }

  // 18 entries across 4 classes
  const entryDefs: Array<{
    no: number;
    title: string;
    cls: EntryClass;
    team: string;
    entrant: string;
    base: number;
    special?: 'tieA' | 'tieB' | 'split' | 'underjudged';
  }> = [
    { no: 101, title: 'Glacier Yoke Fair Isle', cls: 'hand_knit', team: 'Fjord', entrant: 'Maren Lind', base: 8.6, special: 'tieA' },
    { no: 102, title: 'Birch Bark Cable Aran', cls: 'hand_knit', team: 'Cedar', entrant: 'Owen Park', base: 8.6, special: 'tieB' },
    { no: 103, title: 'Solstice Starlight Pullover', cls: 'hand_knit', team: 'Nordic', entrant: 'Freja Holm', base: 8.2 }, // Recused for demo-judge-1!
    { no: 104, title: 'Pinecone Brioche Cardigan', cls: 'hand_knit', team: 'Birch', entrant: 'Soren Dahl', base: 7.4 },
    { no: 105, title: 'Frost Fern Lace Shawl', cls: 'hand_knit', team: 'Meadow', entrant: 'Amina Diallo', base: 7.1 },

    { no: 201, title: 'Velvet Ribbon Upcycle', cls: 'customised', team: 'Studio A', entrant: 'Klara Berg', base: 8.0, special: 'split' },
    { no: 202, title: 'Embroidered Thistle Crew', cls: 'customised', team: 'Loom', entrant: 'Mateo Ruiz', base: 7.7 },
    { no: 203, title: 'Patchwork Tartan Vest', cls: 'customised', team: 'Cairn', entrant: 'Priya Nair', base: 7.2 },
    { no: 204, title: 'Felted Holly Collar', cls: 'customised', team: 'Thistle', entrant: 'Liam Byrne', base: 6.8 },
    { no: 205, title: 'Beaded Snowdrop Hem', cls: 'customised', team: 'Quill', entrant: 'Mei Chen', base: 7.5 },

    { no: 301, title: 'Harbour Guild Trio', cls: 'group', team: 'Dockside', entrant: 'Rowan Shaw', base: 8.1 },
    { no: 302, title: 'Choir Loft Matching Knits', cls: 'group', team: 'Belfry', entrant: 'Elena Popov', base: 7.6 },
    { no: 303, title: 'Lantern Walk Quartet', cls: 'group', team: 'Cobble', entrant: 'Tariq Said', base: 7.0 },
    { no: 304, title: 'Rowing Club Winter Crew', cls: 'group', team: 'Estuary', entrant: 'Nora Walsh', base: 6.9 },

    { no: 401, title: 'Aurora Fibre-Optic Yoke', cls: 'light_up', team: 'Spark', entrant: 'Devon Brooks', base: 8.4 },
    { no: 402, title: 'Constellation LED Cardigan', cls: 'light_up', team: 'Prism', entrant: 'Yuki Tanaka', base: 7.8 },
    { no: 403, title: 'Beacon Lighthouse Jumper', cls: 'light_up', team: 'Beacon', entrant: 'Samir Patel', base: 7.3 },
    { no: 404, title: 'Midwinter Candlelight Cape', cls: 'light_up', team: 'Hearth', entrant: 'Zoe Novak', base: 7.9, special: 'underjudged' },
  ];

  const entries = [];
  for (const e of entryDefs) {
    entries.push(
      await store.repo('Entry').create({
        showId: show.id,
        entryNo: e.no,
        title: e.title,
        class: e.cls,
        team: e.team,
        entrantSub: e.no === 101 ? 'demo-entrant' : `entrant-${e.no}`,
        entrantName: e.entrant,
        stewardSub: steward.sub,
      }),
    );
  }

  const scoreRepo = store.repo('Score');
  const clamp = (n: number, max: number) => Math.max(1, Math.min(max, Math.round(n)));

  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    const def = entryDefs[i];

    for (let jIdx = 0; jIdx < judgeDefs.length; jIdx++) {
      const j = judgeDefs[jIdx];
      // Skip recused judge (Nordic)
      if (j.team === entry.team) continue;
      // Under-judged entry: only 2 judges have scored it so far
      if (def.special === 'underjudged' && jIdx >= 2) continue;

      for (let cIdx = 0; cIdx < criteria.length; cIdx++) {
        const c = criteria[cIdx];
        let val: number;
        if (def.special === 'tieA') {
          // High Craft (9), lower Spirit (7)
          val = clamp((cIdx === 0 ? 9 : cIdx === 3 ? 7 : 8.5) + j.bias * 0.4, c.maxScore);
        } else if (def.special === 'tieB') {
          // Slightly lower Craft (8), higher Spirit (10) => lands within 0.5 of tieA
          val = clamp((cIdx === 0 ? 8 : cIdx === 3 ? 10 : 8.8) + j.bias * 0.4, c.maxScore);
        } else if (def.special === 'split') {
          // Split panel: judges disagree sharply (lopsided rosette!)
          const splitShift = jIdx % 2 === 0 ? 1.8 : -2.2;
          val = clamp(def.base + splitShift, c.maxScore);
        } else {
          const jitter = (rand() - 0.5) * 1.4;
          val = clamp(def.base + j.bias + jitter, c.maxScore);
        }

        await scoreRepo.create({
          entryId: entry.id,
          criterionId: c.id,
          judgeSub: j.sub,
          judgeName: j.name,
          value: val,
          createdAt: nowIso,
        });
      }
    }
  }
}
