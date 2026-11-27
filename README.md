# Rosette Bench

Judges score entries against a weighted rubric; the app normalises for harsh and generous judges, drops high and low outliers when the panel is large enough, recuses same-team conflicts, breaks ties by a published rule, and awards ribbons.

![Screenshot](apps/rosette-bench/docs/screenshot.png)


## This repository

```text
apps/rosette-bench/   the app: React + Vite frontend, Rayfin data model (rayfin/), tests, demo walkthrough
shared/         shared package (@x10/shared): data store, sign-in runtime, UI kit, charts
tools/          deploy, seed, SQL and secrets-check scripts
```

Quick start (no Fabric tenant needed, runs in demo mode with sample data):

```bash
npm install
npm run dev
```

## The problem

Floor judges mark by gut. One harsh judge sinks the best sweater, another gives everything an 8, scores live in a spreadsheet, a judge scores their own team, and ties are settled by shouting.

Rosette Bench enforces five deterministic judging rules:
1. **Weighted score:** `100 × Σ weight_c × (value_c / max_c) / Σ weight_c`.
2. **Judge normalisation:** judges with ≥ 5 scored entries have their marks z-normalised onto the panel mean and SD; judges more than ±1.5 SD from the panel mean are flagged harsh or generous.
3. **Trimming:** with ≥ 5 eligible judges on an entry, the highest and lowest normalised scores are dropped before averaging.
4. **Recusal & under-judged:** a judge on the same team as an entry cannot score it; entries with fewer than 3 eligible judges are flagged `under-judged`.
5. **Placings & tiebreaks:** scores within ±0.5 resolve by highest-weighted criterion, then lower judge disagreement (SD), then earlier entry number. Ribbons follow `[blue, red, yellow, white]`.

## What it looks like

The home screen is an overhead judging table (SVG) with 18 place settings arranged on a linen runner. Each entry is a pleated rosette with one radial pleat per judge scaled to their normalised score—round rosettes show unanimity, lopsided rosettes reveal split panels at a glance, and placing ribbon tails attach once ranked. Five lenses switch between Final Score, Disagreement, Top Criterion, Class, and One Judge; the List toggle shows the ranked table with raw and normalised working. Tools: **Score Sheet**, **Rubric Bench**, **Panel**, **Tiebreak**, and **Ribbon Cut**.

## Prerequisites

- Microsoft Fabric Apps workload enabled in a workspace on a capacity
- Edit permission on the workspace
- Node.js 20+

## Run locally

```bash
npm install
cd apps/rosette-bench
npm run dev        # Demo mode with deterministic seed and persona switcher (port 5245)
npm run dev:fabric # Connected to Fabric backend
```

## Deploy

```bash
cd apps/rosette-bench
npx rayfin up --workspace-id <workspace-id>
```

## Seed

```bash
cd apps/rosette-bench
npm run seed:fabric -- --admin-email you@org.com
```

Assign the first persona (`isAdmin: true`) as Steward to manage the rubric and publish results.

## How it works

| Entity | Purpose | Row security |
| --- | --- | --- |
| `Show` | Show title and status (`open`, `judging`, `published`) | Steward-scoped create/update/delete (`claims.sub.eq(item.stewardSub)`) |
| `Criterion` | Rubric label, weight, max score | Steward-scoped via copied `stewardSub` |
| `Entry` | Entry number, title, class, team | Steward or entrant create; steward update/delete |
| `JudgePanel` | Assigned judges and their conflict team | Steward-scoped via copied `stewardSub` |
| `Score` | Per-judge, per-criterion integer mark | Judge-scoped (`claims.sub.eq(item.judgeSub)`) |

All scoring, normalisation, trimming, and tiebreak logic lives as pure functions in `src/domain/rules.ts`.

## Known limits

- Hiding unpublished scores from entrants is enforced in the UI/domain layer rather than database RLS because all authenticated users share read access to `Score`.
- Team recusal is enforced in `saveJudgeScores` in `src/domain/store.ts` and ignored during standings computation.

## Later

- Multi-show archive and historical judge calibration drift
- Printable judge scorecards with QR codes per entry

## Gallery

**Title:** 12 Days of Fabric Apps: Day 2.3 – Rosette Bench

**Blurb:** Built for AI at Work, Rosette Bench brings statistical fairness to panel judging on a visual overhead judging table. Each entry blooms into a pleated rosette where every pleat is a judge’s z-normalised score—making unanimous winners and split panels obvious at a glance. Built-in outlier trimming, same-team recusal enforcement, and step-by-step tiebreak traces keep every ribbon transparent and auditable, backed by Microsoft Fabric Apps.

**Tags:** `Partner | 12 Days of Fabric Apps`

## License

MIT. See [LICENSE](LICENSE).
