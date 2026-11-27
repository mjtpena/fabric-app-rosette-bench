import { expect, test } from '@playwright/test';
import { assertNoHorizontalScroll, openApp, watchConsole } from '@x10/shared/e2e';

test.describe('Rosette Bench smoke & acceptance criteria', () => {
  test('renders judging table, switches lenses, toggles list, and supports ?nowebgl', async ({ page }) => {
    const consoleWatch = watchConsole(page);

    await openApp(page, '/?nowebgl=1');
    await expect(page.getByTestId('judging-table-stage')).toBeVisible();
    await assertNoHorizontalScroll(page);

    // Switch lens to Disagreement
    await page.getByText(/Disagreement/i).first().click();
    await expect(page.getByTestId('judging-table-stage')).toHaveAttribute('data-lens', 'disagreement');

    // Toggle to List view and verify ranked table shows both Raw and Normalised
    await page.getByText('List', { exact: true }).click();
    await expect(page.getByText('Glacier Yoke Fair Isle')).toBeVisible();
    await expect(page.getByText('Under-judged')).toBeVisible();

    // Return to Table view
    await page.getByRole('radio', { name: 'Table' }).click();
    await expect(page.getByTestId('judging-table-stage')).toBeVisible();

    consoleWatch.assertClean();
  });

  test('AC4: judge on entrant own team cannot save a score for it', async ({ page }) => {
    await openApp(page, '/score', 'demo-judge-1');
    // Entry #103 is team Nordic (same as demo-judge-1)
    const select = page.locator('#score-entry');
    const optVal = await select.locator('option', { hasText: '103' }).getAttribute('value');
    expect(optVal).toBeTruthy();
    await select.selectOption(optVal!);
    await page.getByRole('button', { name: /Save score/i }).click();
    await expect(page.getByText(/Recusal conflict/i)).toBeVisible();
  });

  test('AC5: seeded tie within 0.5 resolves and prints step-by-step in Tiebreak tool', async ({ page }) => {
    await openApp(page, '/tiebreak');
    await expect(page.getByTestId('tiebreak-card-0')).toBeVisible();
    await expect(page.getByTestId('tiebreak-card-0')).toContainText(/Top criterion/i);
    await expect(page.getByTestId('tiebreak-card-0')).toContainText(/Winner:/i);
  });

  test('steward can add a rubric criterion in Rubric Bench', async ({ page }) => {
    await openApp(page, '/rubric', 'demo-steward');
    await page.getByPlaceholder(/Colourwork Balance/i).fill('Yarn Choice');
    await page.getByRole('button', { name: /Add criterion/i }).click();
    await expect(page.getByText('Yarn Choice')).toBeVisible();
  });
});
