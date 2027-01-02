import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
	currencyLacks,
	isTokenChoiceSelectable,
	ledgerBeside,
	resolveDisableMonetaryTokens,
	sharedTokenOptions,
	tokenChoiceOf,
	tokenKeys,
} from './tokenCatalog.ts';

const CATALOG = [
	{ symbol: 'ckBTC', ledger: 'bbbbb-bb', monetary: true, available: false },
	{ symbol: 'ckUSDC', ledger: 'ccccc-cc', monetary: true },
	{ symbol: 'TEST', name: 'Test money', ledger: 'ttttt-tt', monetary: false },
];
const [btc, usdc, play] = sharedTokenOptions(CATALOG);

test('real money is what the realm\'s host offers and the realm does not disable', () => {
	assert.deepEqual([btc, usdc, play].map((token) => isTokenChoiceSelectable(token, false)), [false, true, true]);
	assert.deepEqual([btc, usdc, play].map((token) => isTokenChoiceSelectable(token, true)), [false, false, true]);
	assert.equal(isTokenChoiceSelectable(undefined, true), true, 'a custom ledger is always the realm\'s own choice');
});

test('a token is real money unless its entry or its symbol says otherwise', () => {
	const options = sharedTokenOptions({ REALMS: { ledger: 'r' }, FOO: { ledger: 'f' }, BAR: { ledger: 'b', monetary: false }, NONE: { ledger: '' } });
	assert.deepEqual(options.map((token) => [token.id, token.monetary, token.available]), [
		['REALMS', false, true],
		['FOO', true, true],
		['BAR', false, true],
	]);
	assert.deepEqual(sharedTokenOptions(null), []);
	assert.equal(sharedTokenOptions([...CATALOG, { symbol: 'test', ledger: 'x' }]).length, 3, 'a symbol is listed once');
});

test('the picker shows the token whose ledger the realm has, and no choice while it has none', () => {
	assert.deepEqual(['ttttt-tt', ' bbbbb-bb ', 'zzzzz-zz', ''].map((ledger) => tokenChoiceOf([btc, usdc, play], ledger)), ['TEST', 'ckBTC', 'custom', '']);
});

test('a reader who is not shown the ledger sees the token by its symbol', () => {
	assert.deepEqual(['test', 'MINE', ''].map((symbol) => tokenChoiceOf([btc, usdc, play], '', symbol)), ['TEST', 'custom', '']);
	assert.equal(tokenChoiceOf([btc, usdc, play], 'zzzzz-zz', 'TEST'), 'custom', 'a ledger shown counts more');
});

test('a symbol of the realm\'s own on a listed token\'s ledger is a custom token', () => {
	assert.equal(tokenChoiceOf([btc, usdc, play], 'ttttt-tt', 'MINE', true), 'custom');
	assert.equal(tokenChoiceOf([btc, usdc, play], 'ttttt-tt', 'TEST', true), 'TEST');
	assert.equal(tokenChoiceOf([btc, usdc, play], '', 'TEST', true), '', 'a currency without a ledger is no listed token');
});

test('a realm that does not say disables real money on the test sites only', () => {
	assert.deepEqual(['staging', 'demo', 'test', 'ic', null].map((n) => resolveDisableMonetaryTokens(undefined, n)), [true, true, true, false, false]);
	assert.equal(resolveDisableMonetaryTokens(false, 'demo'), false);
});

test('a token the realm deactivated is marked and cannot be chosen', () => {
	const options = sharedTokenOptions(CATALOG, [{ id: 'TEST', active: false }, { id: 'ckUSDC', active: true }, { id: 'ckBTC' }]);
	assert.deepEqual(options.map((token) => token.inactive), [false, false, true]);
	assert.deepEqual(options.map((token) => isTokenChoiceSelectable(token, false)), [false, true, false]);
});

const OWN = { symbol: 'MINE', ledger: 'mmmmm-mm' };

test('another symbol asks for its ledger, and the realm\'s own symbol brings its ledger back', () => {
	assert.equal(ledgerBeside('MIN', OWN.ledger, OWN), '');
	assert.equal(ledgerBeside('NEW', 'nnnnn-nn', OWN), 'nnnnn-nn');
	assert.equal(ledgerBeside('MINE', '', OWN), OWN.ledger);
	assert.equal(ledgerBeside('MINE', 'nnnnn-nn', OWN), 'nnnnn-nn');
	assert.equal(currencyLacks({ symbol: 'NEW', ledger: '' }, OWN), 'ledger');
	assert.equal(currencyLacks({ symbol: 'NEW', ledger: OWN.ledger }, OWN), null, 'two symbols may share a ledger');
	assert.equal(currencyLacks({ symbol: '', ledger: '' }, OWN), 'symbol');
	assert.equal(currencyLacks(OWN, OWN), null);
});

test('a realm whose currency has no ledger may rename or clear it', () => {
	const own = { symbol: 'POINTS', ledger: '' };
	assert.deepEqual(['MARKS', ''].map((symbol) => currencyLacks({ symbol, ledger: '' }, own)), [null, null]);
	assert.equal(currencyLacks({ symbol: '', ledger: 'nnnnn-nn' }, own), 'symbol');
});

test('only changed token settings are sent, a new symbol with the ledger it is paid on', () => {
	assert.deepEqual(tokenKeys(['nft_canister_id'], OWN.ledger), ['nft_canister_id']);
	assert.deepEqual(tokenKeys(['accounting_currency'], OWN.ledger), ['accounting_currency', 'token_canister_id']);
	assert.deepEqual(tokenKeys(['accounting_currency', 'token_canister_id'], 'n'), ['accounting_currency', 'token_canister_id']);
	assert.deepEqual(tokenKeys(['accounting_currency'], ''), ['accounting_currency'], 'a ledger the reader is not shown is not sent as none');
});

test('the picker keeps test money, real money and the realm\'s own token apart, and warns', () => {
	const source = readFileSync(new URL('./RealmSettings.svelte', import.meta.url), 'utf8');
	const at = ['>Test money<', '>Real money{', '>Your own token<', 'use real money during Alpha'].map((text) => source.indexOf(text));
	assert.ok(at[0] > 0 && at.every((place, i) => i === 0 || place > at[i - 1]), String(at));
});
