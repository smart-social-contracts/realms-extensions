import { expect, test } from '@playwright/test';
import { makeOneYesDecideAtOnce, openExtension, setRootPolicy } from '../../../../_shared/testing/e2e/local-realm';

// Checked through the extension's own list. Only the setup calls the realm: a root of one approval,
// so that the test's admin is one at once, and one yes decides.

test.beforeAll(() => {
  setRootPolicy(1, 1);
  makeOneYesDecideAtOnce();
});

test('the form refuses a proposal without a title or description', async ({ page }) => {
  const { ext, close } = await openExtension(page, 'voting');
  try {
    await ext.getByRole('button', { name: 'Submit Proposal' }).click({ timeout: 120_000 });
    const submit = ext.locator('form button[type="submit"]');
    await expect(submit).toBeDisabled();
    await ext.locator('#rt-title').fill('A title and nothing else');
    await expect(submit).toBeDisabled();
    await ext.locator('#rt-desc').fill('Now with a description.');
    await expect(submit).toBeEnabled();
  } finally {
    await close();
  }
});

test('a member submits a proposal, votes yes on it, and it is executed', async ({ page }) => {
  const title = `E2E poll ${Date.now()}`;
  const { ext, close } = await openExtension(page, 'voting');
  try {
    await ext.getByRole('button', { name: 'Submit Proposal' }).click({ timeout: 120_000 });
    await ext.locator('#rt-title').fill(title);
    await ext.locator('#rt-desc').fill('Created by the voting UI test; safe to ignore.');
    await ext.locator('form button[type="submit"]').click();
    await expect(ext.getByText(/Proposal .*submitted/)).toBeVisible({ timeout: 120_000 });

    // The list shows it open for voting, with no votes; the card nearest the title holds the vote buttons.
    const card = ext.getByText(title).locator('xpath=ancestor::div[.//button[normalize-space()="Yes"]][1]');
    await expect(card.getByText(/Yes 0\b/)).toBeVisible({ timeout: 60_000 });
    await card.getByRole('button', { name: 'Yes' }).click();

    // One yes passes the poll, and it is executed at once.
    const done = ext.locator('div').filter({ hasText: title }).filter({ hasText: 'Executed' });
    await expect(done.first()).toBeVisible({ timeout: 60_000 });
    await expect(ext.getByRole('button', { name: 'Yes' })).toHaveCount(0);
  } finally {
    await close();
  }
});
