import { AppShell } from '@x10/shared/runtime';
import { Card, PageHeader, Section } from '@x10/shared/ui';

import {
  MIN_ELIGIBLE_JUDGES,
  NORMALISE_MIN_ENTRIES,
  OUTLIER_SD,
  TIE_EPSILON,
  TRIM_MIN_JUDGES,
} from '../domain/config';

export function AboutPage() {
  return (
    <AppShell>
      <div className="max-w-3xl mx-auto p-4 md:p-6 space-y-6">
        <PageHeader
          title="About Rosette Bench"
          subtitle="Panel judging with z-score normalisation, outlier trimming & published tiebreaks"
        />

        <Section title="The problem">
          <Card className="p-4 text-sm leading-relaxed space-y-2">
            <p>
              Informal show judging breaks down when one harsh judge sinks a strong entry, another gives everything an
              8, a judge scores their own team, and ties are settled by shouting.
            </p>
            <p>
              Rosette Bench scores every entry against a weighted rubric, normalises harsh and generous judges onto the
              panel distribution, trims extreme highs and lows when five or more judges score, refuses same-team
              conflicts, and resolves ties by a published rule.
            </p>
          </Card>
        </Section>

        <Section title="Rules & thresholds">
          <Card className="p-4 text-sm space-y-2">
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Weighted score:</strong> <code>100 × Σ weight × (value / max) / Σ weight</code>.
              </li>
              <li>
                <strong>Normalisation:</strong> judges with ≥ {NORMALISE_MIN_ENTRIES} scored entries are z-normalised
                onto the panel mean &amp; SD; judges more than ±{OUTLIER_SD} SD from the panel mean are flagged harsh or
                generous.
              </li>
              <li>
                <strong>Trimming:</strong> with ≥ {TRIM_MIN_JUDGES} eligible judges on an entry, the highest and lowest
                normalised scores are dropped before averaging.
              </li>
              <li>
                <strong>Recusal:</strong> a judge on the same team as an entry cannot score it; entries with fewer than{' '}
                {MIN_ELIGIBLE_JUDGES} eligible judges are flagged <code>under-judged</code>.
              </li>
              <li>
                <strong>Tiebreaks:</strong> scores within ±{TIE_EPSILON} resolve by highest-weighted criterion, then
                lower judge disagreement (SD), then earlier entry number.
              </li>
            </ul>
          </Card>
        </Section>

        <Section title="Scope note">
          <Card className="p-4 text-xs text-muted leading-relaxed">
            Rosette Bench supports fair panel judging and transparent show stewardship. It is a scoring aid and does not
            replace competition bylaws.
          </Card>
        </Section>
      </div>
    </AppShell>
  );
}
