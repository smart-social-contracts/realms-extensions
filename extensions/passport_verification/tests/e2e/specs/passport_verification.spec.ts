import { test, expect } from '@playwright/test';

const TIMEOUT = 60000;

test.describe('Passport Verification (ic-passport-proof) E2E', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/extensions/passport_verification', { waitUntil: 'domcontentloaded', timeout: TIMEOUT });
    await expect(page.getByRole('heading', { name: 'Passport Verification' })).toBeVisible({ timeout: TIMEOUT });
  });

  test('the page says what leaves the phone, the steps and the app', async ({ page }) => {
    await expect(page.getByText('Only a proof leaves your phone.')).toBeVisible();
    for (const step of ['Start', 'Scan', 'Verified']) {
      await expect(page.getByText(step, { exact: true }).first()).toBeVisible();
    }
    await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeEnabled();
    await expect(page.getByRole('link', { name: /ic-passport-proof app/ })).toBeVisible();
    await expect(page.getByText(/RariMe/)).toHaveCount(0);
    await page.screenshot({ path: 'test-results/01-idle.png', fullPage: true });
  });

  test('Start makes the realm ask the registry: a request to scan, or what the realm refused', async ({ page }) => {
    test.setTimeout(90000);
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    // A realm that trusts a registry shows the request's QR code and Check; one that trusts none says why.
    const check = page.getByRole('button', { name: 'Check', exact: true });
    const again = page.getByRole('button', { name: 'Try again' });
    await expect(check.or(again).first()).toBeVisible({ timeout: 45000 });
    await page.screenshot({ path: 'test-results/02-after-start.png', fullPage: true });
  });
});
