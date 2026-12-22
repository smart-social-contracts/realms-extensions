import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ONE, PERCENT, formatAmount, formatPercent, formatUnits, moneyArg, sumUnits, toBaseUnits, toRatio, units } from './units.ts';

describe('formatPercent', () => {
	it('shows a ratio as a percentage with the decimals it has', () => {
		assert.equal(formatPercent(50 * PERCENT), '50');
		assert.equal(formatPercent(100_000), '0.1');
		assert.equal(formatPercent(33_333_333), '33.333333');
		assert.equal(formatPercent(ONE), '100');
		assert.equal(formatPercent(0), '0');
		assert.equal(formatPercent(null), '0');
	});
});

describe('toRatio', () => {
	it('reads what a person typed as the integer the realm stores', () => {
		assert.equal(toRatio('50'), 50_000_000);
		assert.equal(toRatio('0.1'), 100_000);
		assert.equal(toRatio('1.10'), 1_100_000);
		assert.equal(toRatio(0.123456), 123_456); // the value of a number input
		assert.equal(toRatio(' 2 '), 2_000_000);
	});

	it('refuses what is not a percentage, or has a seventh decimal', () => {
		for (const bad of ['', 'abc', '1.2.3', '-1', '0.1234567', null, undefined]) assert.equal(toRatio(bad), null, String(bad));
	});

	it('is the inverse of formatPercent', () => {
		for (const ratio of [0, 1, 123_456, 33_333_333, ONE]) assert.equal(toRatio(formatPercent(ratio)), ratio);
	});
});

// 2^53 + 1: the first whole number a JSON number cannot hold. A realm on GGG 0.3.1 replies it as these digits.
const ABOVE_2_53 = '9007199254740993';
// 1 250 912 345.67890123 tokens at 8 decimals, cents and all: JSON.parse of the number gives ...128.
const VALENCIA = '125091234567890123';

describe('units: money as a realm replies it', () => {
	it('reads a number, a string of digits, a BigInt and nothing', () => {
		assert.equal(units(125), 125n);
		assert.equal(units('125'), 125n);
		assert.equal(units(' 125 '), 125n);
		assert.equal(units(125n), 125n);
		assert.equal(units('-40'), -40n); // a SignedMoney
		for (const none of [null, undefined, '', 'abc', '1.5', NaN, Infinity]) assert.equal(units(none as any), 0n, String(none));
	});

	it('keeps every digit of a string above 2^53, which a number loses', () => {
		assert.equal(units(ABOVE_2_53), 9_007_199_254_740_993n);
		assert.equal(units(VALENCIA), 125_091_234_567_890_123n);
		assert.notEqual(units(JSON.parse(VALENCIA)), 125_091_234_567_890_123n); // the reply as a number: digits lost
	});

	it('sums both forms exactly, above 2^53 too', () => {
		assert.equal(sumUnits([ABOVE_2_53, 1]), 9_007_199_254_740_994n); // as numbers: 9007199254740992 + 1 = ...992
		assert.equal(sumUnits([VALENCIA, '1', 2]), 125_091_234_567_890_126n);
		assert.equal(sumUnits(JSON.parse(`[${ABOVE_2_53}, "${ABOVE_2_53}"]`).slice(1).concat(['-3'])), 9_007_199_254_740_990n);
		assert.equal(sumUnits([]), 0n);
	});
});

describe('moneyArg: an amount as an operation takes it', () => {
	it('is a number while JSON holds it exactly, as every realm takes it', () => {
		assert.equal(moneyArg('150000000'), 150_000_000);
		assert.equal(moneyArg(String(Number.MAX_SAFE_INTEGER)), Number.MAX_SAFE_INTEGER);
		assert.equal(moneyArg(-5n), -5);
		assert.equal(moneyArg(null), 0);
	});

	it('is the digits above 2^53, never a rounded number', () => {
		assert.equal(moneyArg(ABOVE_2_53), ABOVE_2_53);
		assert.equal(moneyArg(units(VALENCIA) + 1n), '125091234567890124');
		assert.equal(JSON.stringify({ amount: moneyArg(ABOVE_2_53) }), `{"amount":"${ABOVE_2_53}"}`);
	});
});

describe('toBaseUnits: what a person typed', () => {
	it('is base units as digits, every one kept', () => {
		assert.equal(toBaseUnits('1.5', 8), '150000000');
		assert.equal(toBaseUnits('1250912345.67890123', 8), VALENCIA);
		assert.equal(toBaseUnits('90071992547409.93', 2), ABOVE_2_53);
		assert.equal(toBaseUnits(' 007 ', 0), '7');
		assert.equal(toBaseUnits('0', 2), '0');
	});

	it('refuses what is no amount of the token', () => {
		for (const bad of ['', ' ', 'abc', '1.2.3', '-1', '1.123', '1e3']) assert.equal(toBaseUnits(bad, 2), null, bad);
	});
});

describe('formatUnits and formatAmount: money as people read it', () => {
	it('formatUnits keeps every digit, in both forms', () => {
		assert.equal(formatUnits(VALENCIA, 8), '1250912345.67890123');
		assert.equal(formatUnits(150_000_000, 8), '1.5');
		assert.equal(formatUnits(sumUnits([ABOVE_2_53, 1]), 2), '90071992547409.94');
		assert.equal(formatUnits('-150', 2), '-1.5');
		assert.equal(formatUnits('5', 0), '5');
	});

	it('formatAmount groups and rounds as toLocaleString did, exactly at any size', () => {
		assert.equal(formatAmount(123_456_789, 8, 4, 'en-US'), (1.23456789).toLocaleString('en-US', { maximumFractionDigits: 4 }));
		assert.equal(formatAmount('500000', 2, 2, 'en-US'), '5,000');
		assert.equal(formatAmount(VALENCIA, 8, 4, 'en-US'), '1,250,912,345.6789');
		assert.equal(formatAmount(VALENCIA, 8, 8, 'en-US'), '1,250,912,345.67890123');
		assert.equal(formatAmount(ABOVE_2_53, 0, 0, 'en-US'), '9,007,199,254,740,993');
		assert.equal(formatAmount(15, 1, 0, 'en-US'), '2'); // an exact half, away from zero
		assert.equal(formatAmount(-15, 1, 0, 'en-US'), '-2');
		assert.equal(formatAmount(-4, 1, 0, 'en-US'), '0');
		assert.equal(formatAmount('150', 2, 2, 'de-DE'), '1,5');
		assert.equal(formatAmount(null, 2), '0');
	});
});
