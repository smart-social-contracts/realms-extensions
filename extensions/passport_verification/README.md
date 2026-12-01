# Passport Verification

Prove you are a real person with your passport, once per realm, with the
[ic-passport-proof](https://github.com/smart-social-contracts/ic-passport-proof) Android app. Only a
zero-knowledge proof leaves the phone; the realm checks the answer itself and records a verified `passport`
identity, with no reviewer.

## How it works

1. **Start**: the page calls `identity_submit` with `kind` `passport`, `issuer` `ic-passport-proof` and an empty
   `ref`. The realm, the requester, asks the passport registry for a request (at least 18 years old) and answers
   with its link, `ipp://request?c=<registry>&r=<id>`, shown as a QR code.
2. **Scan**: the member scans it with the app, which shows who asks ("València") and what, reads the passport's
   chip and sends the proof to the registry.
3. **Check**: the page calls `identity_submit` again with that link. The realm reads the registry's answer and
   checks it: its own request, its scope, verified, the age. It keeps the registry's identifier for the person in
   this realm; another member presenting the same passport is refused.

The realm must trust the registry first: `realm_configure_trust_policy` with `identity_verifiers` (governed), as in
realms-gos `src/realm_backend/api/verifiers.py`. A realm that trusts no registry keeps the identity pending for a
review, and the page says it gave no request to scan.

This replaces the RariMe flow (version 1.x): RariMe's app is gone. GGG's own rule for verifiers is proposed in
[ggg#78](https://github.com/smart-social-contracts/ggg/issues/78).

## Realm operations

- `identity_submit`: asks (empty `ref`) and checks (the request's link).

## Tests

`cd frontend-rt && npm test`: the page's reading of the realm's replies (`src/request.test.ts`).
