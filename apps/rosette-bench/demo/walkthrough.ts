import type { DemoScript } from '@x10/shared/demo';

export const script: DemoScript = {
  title: 'Rosette Bench: Panel judging with normalisation',
  persona: 'demo-steward',
  scenes: [
    {
      id: 'hook',
      say: [
        'One harsh judge can sink the best sweater in a winter knitwear show while a generous judge inflates every mark.',
        'Rosette Bench lays all eighteen entries out on an overhead judging table as pleated rosettes.',
      ],
      async run(h) {
        await h.goto('/', 'demo-steward');
        await h.pause(2000);
      },
    },
    {
      id: 'lenses',
      say: [
        'Each pleat is one judge’s normalised score, so unanimous panels form round rosettes and split panels look visibly lopsided.',
        'Switching to the Disagreement lens highlights split panels, and One Judge isolates a single judge’s pleats.',
      ],
      async run(h) {
        await h.click(h.page.getByText(/Disagreement/i).first());
        await h.pause(1500);
        await h.click(h.page.getByText(/One Judge/i).first());
        await h.pause(1500);
        await h.click(h.page.getByText(/Final Score/i).first());
        await h.pause(1000);
      },
    },
    {
      id: 'list-view',
      say: [
        'The list view shows both raw and normalised ranks side by side, plus under-judged flags and ribbon placings.',
      ],
      async run(h) {
        await h.click(h.page.getByText('List', { exact: true }));
        await h.pause(1800);
        await h.click(h.page.getByRole('radio', { name: 'Table' }));
        await h.pause(1000);
      },
    },
    {
      id: 'recusal',
      say: [
        'On the Score Sheet, a judge from team Nordic is automatically refused when attempting to score their own team’s entry.',
      ],
      async run(h) {
        await h.goto('/score', 'demo-judge-1');
        await h.select(h.page.locator('#score-entry'), /103 Solstice Starlight Pullover/i);
        await h.click(h.page.getByRole('button', { name: /Save score/i }));
        await h.pause(1800);
      },
    },
    {
      id: 'tiebreak',
      say: [
        'Ties within half a point resolve transparently in Tiebreak: highest-weighted criterion first, then lower disagreement, then entry number.',
        'Built on Microsoft Fabric Apps, Rosette Bench turns panel judging into a fair, auditable ribbon ceremony.',
      ],
      async run(h) {
        await h.goto('/tiebreak', 'demo-steward');
        await h.pause(2200);
      },
    },
  ],
};
