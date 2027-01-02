# Changelog

All notable changes to the Vault extension will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Next to each token, links to its website, its ledger and its index canister; the IDs leave "Technical details".

## [0.3.2] - 2026-12-26

### Fixed
- A payment's outcome is named by the status the realm answers. `unconfirmed` says the ledger gave no clear answer,
  the money may have left and nothing was refunded: the payment is not to be sent again, but settled with
  `transfer_revert`. A status the page does not know is shown as the realm gives it.
- The payment confirmation names the recipient by principal first; the member's nickname follows, quoted, without
  characters that change the direction of text, and is flagged when another member uses it too.
- Amounts of a token with 0 or 1 decimals are drawn.
- A payment is sent only once confirmed: through the host's dialog, or the browser's own where the host has none.
  When no dialog can be shown, the page says so and sends nothing.

## [0.3.1] - 2026-12-24

### Changed
- The page is built from its committed package-lock.json, with no install script (`npm ci --ignore-scripts`).

## [0.1.0] - 2025-10-16

### Added
- Initial release of Vault extension
- Embedded vault logic directly in realm_backend canister
- ckBTC balance tracking and management
- Transaction history sync from ICRC ledger
- Admin-controlled token transfers
- Test mode support for development
- Integration with Realms Treasury entity
- Comprehensive documentation and examples

### Architecture
- Migrated from separate vault canister to embedded extension model
- Eliminated inter-canister call overhead
- Direct integration with realm entities for atomic operations

### Dependencies
- basilisk
- ic-python-db>=1.0.0
- ic-python-logging>=1.0.0

### Security
- ⚠️ WARNING: Not production-ready, use only for testing
- Admin-only transfer restrictions
- Balance validation and tracking

[0.1.0]: https://github.com/smart-social-contracts/realms-extension-vault/releases/tag/v0.1.0
