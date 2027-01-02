/**
 * Treasury token picker for realm settings.
 *
 * The catalog — which shared ledgers exist, with indexer and decimals — is
 * whatever the realm reports: the `token_catalog` operation (a list) and the
 * realm's `shared_tokens_json` (a symbol → entry map). This module holds no
 * canister ids: only card descriptions and the test-mode selectability rules.
 */

export const CUSTOM_TOKEN_ID = 'custom';

export interface SharedTokenCatalogEntry {
	ledger: string;
	indexer?: string;
	/** The token's own website. */
	page?: string;
	decimals?: number;
	name?: string;
	symbol?: string;
	description?: string;
	monetary?: boolean;
	available?: boolean;
}

export interface SharedTokenOption {
	id: string;
	name: string;
	symbol: string;
	description: string;
	decimals: number;
	ledger: string;
	indexer?: string;
	/** The token's own website. */
	page?: string;
	monetary: boolean;
	/** False where the realm does not offer it. */
	available: boolean;
	/** The realm registered it and deactivated it since. */
	inactive: boolean;
}

/** The realm's currency: its symbol and the ledger it is paid on. */
export interface Currency {
	symbol: string;
	ledger: string;
}

const TOKEN_INFO: Record<string, { name: string; description: string }> = {
	RLM: { name: 'Realms Token', description: 'The shared mundus-wide token, common to all realms' },
	REALMS: { name: 'REALMS Token', description: 'The shared mundus-wide token, common to all realms' },
	CKBTC: { name: 'ckBTC', description: 'Chain-Key Bitcoin — IC-native Bitcoin twin' },
	CKUSDC: { name: 'ckUSDC', description: 'Chain-Key USDC — IC-native USD stablecoin' },
	CKEURC: {
		name: 'ckEURC',
		description: 'Circle EURC on Ethereum, chain-key — IC-native euro stablecoin'
	}
};

/** Symbols that are not real money when their entry does not say. */
const NON_MONETARY = new Set(['RLM', 'REALMS']);

export function sharedTokenOptions(
	catalog: Record<string, SharedTokenCatalogEntry> | SharedTokenCatalogEntry[] | null | undefined,
	registered: { id: string; active?: boolean }[] = []
): SharedTokenOption[] {
	const out: SharedTokenOption[] = [];
	const entries: [string, SharedTokenCatalogEntry][] = Array.isArray(catalog)
		? catalog.map((entry) => [String(entry?.symbol || ''), entry])
		: Object.entries(catalog || {});
	for (const [symbol, entry] of entries) {
		const ledger = String(entry?.ledger || '').trim();
		if (!symbol.trim() || !ledger) continue;
		if (out.some((token) => token.id.toUpperCase() === symbol.toUpperCase())) continue;
		const info = TOKEN_INFO[symbol.toUpperCase()];
		out.push({
			id: symbol,
			symbol,
			name: entry.name || info?.name || symbol,
			description: entry.description || info?.description || `Shared ${symbol} ledger`,
			decimals: entry.decimals ?? 8,
			ledger,
			indexer: String(entry.indexer || '').trim() || undefined,
			page: entry.page,
			monetary: entry.monetary ?? !NON_MONETARY.has(symbol.toUpperCase()),
			available: entry.available !== false,
			inactive: registered.some((token) => token.id === symbol && token.active === false)
		});
	}
	return out;
}

/** The card of the token a realm has: the one with its ledger and its symbol, as two symbols may share a ledger. A reader
 * the realm does not show the ledger (`full` false) sees it by the symbol. '' while it has none, so that no choice looks
 * made. */
export function tokenChoiceOf(options: SharedTokenOption[], ledger: string, currency = '', full = false): string {
	const id = ledger.trim();
	const symbol = currency.trim().toUpperCase();
	if (!id && (full || !symbol)) return '';
	const same = (token: SharedTokenOption) =>
		(!id || token.ledger === id) && (!symbol || token.symbol.toUpperCase() === symbol);
	return options.find(same)?.id ?? CUSTOM_TOKEN_ID;
}

/** Whether a catalog token can be chosen: not one the realm does not offer or deactivated, nor real money where the
 * realm disables it. A custom ledger (no option) always can. */
export function isTokenChoiceSelectable(token: SharedTokenOption | undefined, monetaryDisabled: boolean): boolean {
	return !token || (token.available && !token.inactive && !(token.monetary && monetaryDisabled));
}

/** The ledger beside an edited symbol: another symbol is another token, so the ledger of the realm's own goes, and comes
 * back with its symbol. */
export function ledgerBeside(symbol: string, ledger: string, own: Currency): string {
	if (symbol === own.symbol) return ledger || own.ledger;
	return ledger === own.ledger ? '' : ledger;
}

/** What a currency needs before it can replace the realm's own: a symbol, and a ledger where the realm has one. */
export function currencyLacks(next: Currency, own: Currency): 'symbol' | 'ledger' | null {
	if (!next.symbol) return next.ledger || own.ledger ? 'symbol' : null;
	return !next.ledger && own.ledger && next.symbol !== own.symbol ? 'ledger' : null;
}

/** The token settings to send: the changed ones, and with a new symbol its ledger, which a launched realm wants named
 * even when it is the one it has. */
export function tokenKeys(changed: string[], ledger: string): string[] {
	return ledger && changed.includes('accounting_currency') ? [...new Set([...changed, 'token_canister_id'])] : changed;
}

export function resolveDisableMonetaryTokens(
	explicit: boolean | null | undefined,
	network?: string | null
): boolean {
	if (typeof explicit === 'boolean') return explicit;
	const n = (network || '').trim().toLowerCase();
	return n === 'staging' || n === 'demo' || n === 'test';
}
