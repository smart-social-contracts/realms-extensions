# Vault UI test (local realm)

`specs/vault.local.spec.ts` drives the vault on a realm started with `realms local start` (icp-cli and PocketIC, the
released realm canisters). CI runs it in `.github/workflows/vault-local-e2e.yml`.

The realm's treasury gets a token on a ledger of its own: `local-ledger.ts` downloads DFINITY's ICRC-1 ledger (the
code ckBTC runs, pinned by its sha256), creates it on the realm's local network and gives the realm's local identity
its supply. Then:

1. The local identity, the realm's founder, is billed an invoice and pays it on the ledger.
2. An admin books the payment from the vault (Admin → Check invoice payments) and sees it in the balance and the
   activity.
3. The admin looks the invoice up and finds it paid.
4. The admin sends part of it to a member.

After each step the test checks the ledger's balances and the realm's books (`treasury_view`).

## Run it locally

You need the realms CLI (`pip install realms-gos`), Node.js 20+, and Chromium for Playwright 1.52.

```bash
# From the repository root: a realm, the vault from this checkout, a minimal codex, launched.
realms local start --yes
(cd extensions/vault/frontend-rt && npm install && npm run build)
(cd /tmp && realms new codex ci-codex)
realms local publish extensions/vault /tmp/ci-codex --install
realms local setup --codex ci_codex

# The test
npm install --prefix extensions/_shared/testing/e2e
npm install --prefix extensions/vault/tests/e2e
cd extensions/vault/tests/e2e && npx playwright test
```

The test runs once on a realm: it registers the token and pays the realm's first invoice. Start the next run with
`realms local start --fresh --yes`.

`REALMS_HOME`, `REALMS_LOCAL_HOME` and `ICP_BIN` point the test at another realm folder or another `icp`, as they do
`realms local`.
