import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { isTokenChoiceSelectable, matchSharedToken, resolveDisableMonetaryTokens, sharedTokenOptions, tokenChoiceOf } from './tokenCatalog.ts';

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

test('the realm\'s token is found by its ledger, then by its symbol', () => {
	assert.equal(matchSharedToken([btc, usdc], { symbol: 'ckUSDC', token_canister_id: 'bbbbb-bb' }), btc);
	assert.equal(matchSharedToken([btc, usdc], { symbol: 'CKUSDC' }), usdc);
	assert.equal(matchSharedToken([btc, usdc], {}), undefined);
	assert.equal(matchSharedToken([play], { symbol: 'TEST', token_canister_id: 'zzzzz-zz' }), undefined, 'a ledger of its own');
});

test('the picker shows the token the realm has, and no choice while it has none', () => {
	const choice = (symbol: string, token_canister_id: string) => tokenChoiceOf([btc, usdc, play], { symbol, token_canister_id });
	assert.deepEqual([choice('', 'ttttt-tt'), choice('TEST', 'zzzzz-zz'), choice('', '')], ['TEST', 'custom', '']);
});

test('a realm that does not say disables real money on the test sites only', () => {
	assert.deepEqual(['staging', 'demo', 'test', 'ic', null].map((n) => resolveDisableMonetaryTokens(undefined, n)), [true, true, true, false, false]);
	assert.equal(resolveDisableMonetaryTokens(false, 'demo'), false);
});

test('the picker keeps test money, real money and the realm\'s own token apart, and warns', () => {
	const source = readFileSync(new URL('./RealmSettings.svelte', import.meta.url), 'utf8');
	const at = ['>Test money<', '>Real money{', '>Your own token<', 'use real money during Alpha'].map((text) => source.indexOf(text));
	assert.ok(at[0] > 0 && at.every((place, i) => i === 0 || place > at[i - 1]), String(at));
});
