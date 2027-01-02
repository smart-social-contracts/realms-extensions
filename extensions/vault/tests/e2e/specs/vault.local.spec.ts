import { expect, test } from '@playwright/test';
import {
  localStatus,
  makeOneYesDecideAtOnce,
  openExtension,
  randomPrincipal,
  realmCall,
  setRootPolicy,
} from '../../../../_shared/testing/e2e/local-realm';
import { DECIMALS, FEE, SYMBOL, balanceOf, deployLedger, pay } from '../local-ledger';

// The vault on a local realm whose treasury holds a ckBTC-style token on a ledger of its own (local-ledger.ts). A
// member pays an invoice on the ledger; an admin books the payment from the vault, sees it in the balance and the
// activity, looks the invoice up, and sends part of it to a member. Each step is checked in the UI, then on the ledger
// and in the realm's books. The realm's root department approves alone, so a payment from the treasury runs at once.
// It runs once on a realm: it registers the token and bills the first invoice it pays.

const BILL = 25_000_000; // 0.25 ckBTC
const SENT = 10_000_000; // 0.10 ckBTC

let ledger = '';
let realm = '';
let invoice = '';

/** What the realm's books say its ROOT fund holds in the token. A realm's reply writes money as a string of digits. */
function booked(): number {
  return Number(realmCall('treasury_view', {}).funds.ROOT?.[SYMBOL] ?? 0);
}

test.describe.configure({ mode: 'serial' });

test.beforeAll(async () => {
  test.setTimeout(10 * 60 * 1000);
  const status = localStatus() as ReturnType<typeof localStatus> & { principal: string };
  realm = status.canisters.realm_backend;
  ledger = await deployLedger();
  // Setting the currency is governed: under a root of one approval it applies at once, instead of waiting for a vote.
  setRootPolicy(1, 1);
  makeOneYesDecideAtOnce();
  // Its ledger from the start: a launched realm's token keeps the one it is registered on.
  realmCall('realm_configure_tokens', { accounting_currency: SYMBOL, accounting_currency_decimals: DECIMALS, token_canister_id: ledger });
  const token = realmCall('treasury_view', {}).tokens.find((t: { id: string }) => t.id === SYMBOL);
  expect(token).toMatchObject({ ledger, fee: String(FEE), decimals: DECIMALS });

  // The local identity, the realm's founder and a member, is billed and pays on the ledger.
  const billed = realmCall('invoice_create', {
    payer: status.principal,
    amount: BILL,
    items: [{ concept: 'vault e2e', amount: BILL }],
  });
  invoice = billed.invoice;
  expect(billed.pay_to.owner).toBe(realm);
  pay(ledger, realm, BILL, billed.pay_to.subaccount);
  expect(balanceOf(ledger, realm, billed.pay_to.subaccount)).toBe(BILL);
});

test('an admin books the paid invoice and sees it in the balance and the activity', async ({ page }, testInfo) => {
  const { ext, close } = await openExtension(page, 'vault');
  try {
    await expect(ext.getByRole('heading', { name: 'Vault' })).toBeVisible({ timeout: 120_000 });
    await expect(ext.getByRole('link', { name: 'Ledger' })).toHaveAttribute('href', `https://dashboard.internetcomputer.org/canister/${ledger}`);
    await ext.getByRole('button', { name: 'Admin' }).click();
    await ext.getByRole('button', { name: 'Check invoice payments' }).click();
    await expect(ext.getByText('Checked 1 open invoice; 1 newly paid.')).toBeVisible({ timeout: 120_000 });
    await page.screenshot({ path: testInfo.outputPath('01-invoice-checked.png') });

    // The realm moved the payment into its main account, which cost it the ledger's fee.
    await expect(ext.getByText(`0.2499999 ${SYMBOL}`).first()).toBeVisible({ timeout: 60_000 });
    await ext.getByRole('button', { name: 'Activity' }).click();
    await expect(ext.getByText(`payment of ${invoice}`)).toBeVisible({ timeout: 60_000 });
    await page.screenshot({ path: testInfo.outputPath('02-activity.png') });
  } finally {
    await close();
  }

  expect(balanceOf(ledger, realm)).toBe(BILL - FEE);
  expect(booked()).toBe(BILL - FEE);
});

test('an admin looks the invoice up and finds it paid', async ({ page }, testInfo) => {
  const { ext, close } = await openExtension(page, 'vault');
  try {
    await expect(ext.getByRole('heading', { name: 'Vault' })).toBeVisible({ timeout: 120_000 });
    await ext.getByRole('button', { name: 'Lookup' }).click();
    await ext.getByPlaceholder('Invoice ID (e.g. INV-1)').fill(invoice);
    await ext.getByRole('button', { name: 'Check', exact: true }).click();
    await expect(ext.getByText(`Invoice ${invoice}`)).toBeVisible({ timeout: 120_000 });
    await expect(ext.getByText(/^Paid$/i)).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath('03-lookup.png') });
  } finally {
    await close();
  }
});

test('an admin sends part of it to a member, and the ledger and the books agree', async ({ page }, testInfo) => {
  const member = randomPrincipal();
  realmCall('user_add', { user: member });

  const { ext, realm: realmFrame, close } = await openExtension(page, 'vault');
  try {
    await expect(ext.getByText(`0.2499999 ${SYMBOL}`).first()).toBeVisible({ timeout: 120_000 });
    await ext.getByRole('button', { name: 'Send', exact: true }).first().click();
    await expect(ext.getByRole('heading', { name: 'Send tokens' })).toBeVisible();
    await ext.locator('#v-to').fill(member);
    await ext.locator('#v-amount').fill('0.1');
    await page.screenshot({ path: testInfo.outputPath('04-send-form.png') });
    await ext.locator('form').getByRole('button', { name: 'Send', exact: true }).click();

    // The realm asks first, in a dialog of its own.
    const dialog = realmFrame.getByRole('dialog');
    await expect(dialog.getByText('Confirm send')).toBeVisible({ timeout: 60_000 });
    await dialog.getByRole('button', { name: 'Send', exact: true }).click();

    // The vault shows the outcome under the form, and the realm repeats it in a notice of its own.
    await expect(ext.locator('#main-content').getByText(/^Sent 0\.10 ckBTC to /)).toBeVisible({ timeout: 120_000 });
    await page.screenshot({ path: testInfo.outputPath('05-sent.png') });
  } finally {
    await close();
  }

  expect(balanceOf(ledger, member)).toBe(SENT);
  expect(balanceOf(ledger, realm)).toBe(BILL - FEE - SENT - FEE);
  expect(booked()).toBe(BILL - FEE - SENT - FEE);
});
