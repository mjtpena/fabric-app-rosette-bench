import { test } from '@playwright/test';
import { openApp } from '@x10/shared/e2e';
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.resolve(import.meta.dirname, '../docs/redesign');

test.describe('Screenshots', () => {
  test.skip(!process.env.SCREENSHOTS, 'Set SCREENSHOTS=1 to capture screenshots');

  test('capture 6 high-signal screenshots', async ({ page }, testInfo) => {
    fs.mkdirSync(OUT, { recursive: true });
    const isDesktop = testInfo.project.name === 'desktop';

    if (isDesktop) {
      // 1. desktop-light-stage.png
      await openApp(page, '/');
      await page.evaluate(() => {
        document.documentElement.classList.remove('dark');
        document.documentElement.dataset.theme = 'light';
      });
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(OUT, 'desktop-light-stage.png') });

      // 2. desktop-dark-stage.png
      await page.evaluate(() => {
        document.documentElement.classList.add('dark');
        document.documentElement.dataset.theme = 'dark';
      });
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(OUT, 'desktop-dark-stage.png') });

      // 3. desktop-lens.png (light + Disagreement lens + split panel focused)
      await page.evaluate(() => {
        document.documentElement.classList.remove('dark');
        document.documentElement.dataset.theme = 'light';
      });
      await page.getByText(/Disagreement/i).first().click();
      await page.getByTestId('rosette-201').click();
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(OUT, 'desktop-lens.png') });

      // 4. desktop-tool.png (Tiebreak tool)
      await openApp(page, '/tiebreak');
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(OUT, 'desktop-tool.png') });
    } else {
      // 5. phone-light-stage.png
      await openApp(page, '/');
      await page.evaluate(() => {
        document.documentElement.classList.remove('dark');
        document.documentElement.dataset.theme = 'light';
      });
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(OUT, 'phone-light-stage.png') });

      // 6. phone-dark-stage.png
      await page.evaluate(() => {
        document.documentElement.classList.add('dark');
        document.documentElement.dataset.theme = 'dark';
      });
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(OUT, 'phone-dark-stage.png') });
    }
  });
});
