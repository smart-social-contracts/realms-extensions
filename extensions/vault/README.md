# Vault Extension for Realms

A secure digital asset and token management extension that provides treasury functionality for Realms.

## Features

- **ckBTC Balance Tracking**: Monitor user deposits and withdrawals
- **Vault Balance Queries**: Query the vault's total ckBTC balance directly from the ledger
- **Transaction History**: Complete audit trail of all vault operations
- **Admin-Controlled Transfers**: Only realm admins can transfer tokens out
- **ICRC Integration**: Direct integration with ICRC-1 ledger and indexer canisters
- **Test Mode Support**: Mock transactions for development and testing
- **Treasury Integration**: Seamlessly works with Realms Treasury entity

## Architecture

This extension embeds the full vault logic directly in the realm_backend canister, eliminating inter-canister call overhead and providing atomic operations with realm data.

```
realm_backend canister
├── vault extension
│   ├── vault_lib/ (core logic)
│   │   ├── candid_types.py
│   │   ├── constants.py
│   │   ├── entities.py
│   │   ├── ic_util_calls.py
│   │   └── core.py
│   └── entry.py (extension API)
└── ggg/Treasury (integrates with vault)
```

## Installation

### As an Extension Developer (Testing)

```bash
# The realms CLI, then a local realm (icp-cli and PocketIC, the released realm canisters)
pip install realms-gos
realms local start --yes

# This checkout's vault, with a minimal codex, then launch the realm
(cd extensions/vault/frontend-rt && npm install && npm run build)
(cd /tmp && realms new codex ci-codex)
realms local publish extensions/vault /tmp/ci-codex --install
realms local setup --codex ci_codex
```

The UI test runs on such a realm: see [tests/e2e/README.md](tests/e2e/README.md).

### As a Realm Operator (Production)

```bash
# Install from GitHub release
realms extension install vault \
  --from https://github.com/smart-social-contracts/realms-extension-vault/releases/download/v0.1.0/vault-0.1.0.zip

# Or from extension registry (future)
realms extension install vault@0.1.0

# Deploy
realms realm deploy
```

## Usage

### Initialize Treasury

```python
from ggg import Treasury

# Create treasury linked to your realm
treasury = Treasury(_id="main_treasury", name="Main Treasury")
treasury.vault_principal_id = ic.id().to_str()  # Extension runs in same canister
```

### Check Balance

```python
balance = yield treasury.get_balance()
# Returns: {"principal_id": "xxx", "amount": 1000}
```

### Transfer Tokens

```python
result = yield treasury.send(
    to_principal="recipient-principal-id",
    amount=100
)
# Returns: {"transaction_id": 42}
```

### Sync Transaction History

```python
yield treasury.refresh()
# Updates Treasury with latest transactions from ICRC ledger
```

### Check Vault's Total Balance

```python
# Get the vault's actual ckBTC balance from the ledger
result = yield get_vault_balance({})
# Returns: {
#   "vault_principal": "h5vpp-qyaaa-aaaac-qai3a-cai",
#   "balance": 100000000,  # in satoshis
#   "balance_btc": "1.00000000"  # in BTC
# }
```

#### Using icp-cli:

```bash
# The realm backend's canister id (the vault holds the realm's treasury)
VAULT_ID=h5vpp-qyaaa-aaaac-qai3a-cai

# Query its balance on the ckBTC ledger (mainnet, where staging realms live too)
icp canister call mxzaz-hqaaa-aaaar-qaada-cai icrc1_balance_of \
  "(record { owner = principal \"$VAULT_ID\"; subaccount = null })" --query -n ic
```

## Extension API

The extension exposes the following functions:

- `get_balance(args)` - Get user balance for a specific principal
- `get_vault_balance(args)` - Get the vault's total ckBTC balance from the ledger
- `get_status(args)` - Get vault status and stats
- `get_transactions(args)` - Get transaction history for a principal
- `transfer(args)` - Transfer tokens to a principal (admin only)
- `refresh(args)` - Sync transaction history from ICRC ledger

## Compatibility

- **Realms Version**: >=0.1.0, <0.2.x
- **Python**: 3.10.7
- **Required Dependencies**:
  - basilisk
  - ic-python-db>=1.0.0
  - ic-python-logging>=1.0.0

## Development

### Project Structure

```
realms-extension-vault/
├── backend/
│   ├── vault_lib/
│   │   ├── __init__.py
│   │   ├── candid_types.py
│   │   ├── constants.py
│   │   ├── entities.py
│   │   ├── ic_util_calls.py
│   │   └── core.py
│   ├── __init__.py
│   └── entry.py
├── frontend/
│   ├── lib/extensions/vault/
│   └── routes/(sidebar)/extensions/vault/
├── tests/
│   └── e2e/            # UI test on a local realm (realms local start)
├── manifest.json
├── README.md
└── CHANGELOG.md
```

### Running Tests

The vault's test is a UI test on a realm started with `realms local start`, with a ckBTC-style ledger of its own:
see [tests/e2e/README.md](tests/e2e/README.md). CI runs it in `.github/workflows/vault-local-e2e.yml`.

### Packaging for Distribution

```bash
realms extension package .
# Creates: vault-0.1.0.zip
```

### Publishing a Release

```bash
git tag -a v0.1.0 -m "Release 0.1.0"
git push origin v0.1.0

# Create GitHub release with package
gh release create v0.1.0 vault-0.1.0.zip \
  --title "Vault v0.1.0" \
  --notes "Initial release"
```

## Security Considerations

**⚠️ WARNING: This extension is in early development and not production-ready.**

- Funds stored via this extension could be lost
- Only tested on local and staging networks
- Admin controls are critical - protect admin principals
- Test thoroughly before mainnet deployment
- Use test mode for development

## Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch
3. Add tests for new functionality
4. Ensure all tests pass
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Support

- **Issues**: https://github.com/smart-social-contracts/realms-extension-vault/issues
- **Documentation**: https://github.com/smart-social-contracts/realms-extension-vault
- **Realms Docs**: https://realmsgos.org/docs
