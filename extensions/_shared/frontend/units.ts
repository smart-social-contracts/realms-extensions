/**
 * Token amounts: the realm keeps whole base units, people read and type amounts in tokens.
 *
 * A realm replies money as a number before GGG 0.3.1 and as a string of digits from it on (a SignedMoney with a "-").
 * JSON.parse keeps a number exactly only up to 2^53 (9 007 199 254 740 992); a string keeps every digit. So an amount
 * is read with ``units`` into a BigInt, summed and compared as one, and shown with ``formatUnits`` or ``formatAmount``.
 */

/** Money as a realm replies it: a number (before GGG 0.3.1), a string of digits (from it on), or nothing. */
export type Amount = number | string | bigint | null | undefined;

const INTEGER = /^-?\d+$/;

/** ``amount`` in exact base units: a string keeps every digit, a number the ones JSON gave it; nothing, or what is no
 *  whole amount, is 0. */
export function units(amount: Amount): bigint {
	if (typeof amount === 'bigint') return amount;
	if (typeof amount === 'number') return Number.isFinite(amount) ? BigInt(Math.trunc(amount)) : 0n;
	if (typeof amount === 'string') {
		const text = amount.trim();
		return INTEGER.test(text) ? BigInt(text) : 0n;
	}
	return 0n;
}

/** What ``amounts`` add up to, exactly. */
export function sumUnits(amounts: Iterable<Amount>): bigint {
	let total = 0n;
	for (const amount of amounts) total += units(amount);
	return total;
}

const SAFE = BigInt(Number.MAX_SAFE_INTEGER);

/**
 * Base units as the argument of an operation: a number while JSON carries it exactly, as every realm has always taken
 * it; above 2^53, its digits. A realm operation that reads the argument with ``int()`` takes the digits exactly, and one
 * that wants a number refuses them: neither stores an amount the screen did not mean, as a rounded number would.
 */
export function moneyArg(amount: Amount): number | string {
	const exact = units(amount);
	return exact <= SAFE && exact >= -SAFE ? Number(exact) : exact.toString();
}

/** ``amount`` base units as a decimal string with ``decimals`` places, trailing zeros dropped. */
export function formatUnits(amount: Amount, decimals: number): string {
	const exact = units(amount);
	const sign = exact < 0n ? '-' : '';
	const digits = (exact < 0n ? -exact : exact).toString().padStart(decimals + 1, '0');
	if (!decimals) return sign + digits;
	const frac = digits.slice(-decimals).replace(/0+$/, '');
	return sign + (frac ? `${digits.slice(0, -decimals)}.${frac}` : digits.slice(0, -decimals));
}

/**
 * ``amount`` base units as people read money in ``locale``: grouped, at most ``maxFraction`` of its ``decimals`` places
 * (an exact half rounded away from zero), trailing zeros dropped. Exact at any size, where a Number would round.
 */
export function formatAmount(amount: Amount, decimals: number, maxFraction = decimals, locale?: string): string {
	const exact = units(amount);
	const magnitude = exact < 0n ? -exact : exact;
	const keep = Math.max(0, Math.min(maxFraction, decimals));
	const drop = 10n ** BigInt(decimals - keep);
	const scaled = magnitude / drop + ((magnitude % drop) * 2n >= drop && drop > 1n ? 1n : 0n);
	const unit = 10n ** BigInt(keep);
	const whole = scaled / unit;
	const frac = keep ? (scaled % unit).toString().padStart(keep, '0').replace(/0+$/, '') : '';
	const text = whole.toLocaleString(locale) + (frac ? decimalSeparator(locale) + frac : '');
	return exact < 0n && scaled > 0n ? `-${text}` : text;
}

function decimalSeparator(locale?: string): string {
	return new Intl.NumberFormat(locale).formatToParts(1.5).find((part) => part.type === 'decimal')?.value ?? '.';
}

/** What a person typed (a decimal number of tokens) as base units, every digit kept; null when it is not an amount with
 *  at most ``decimals`` places. Send it with ``moneyArg``, compare it with ``units``. */
export function toBaseUnits(input: string, decimals: number): string | null {
	const combined = baseDigits(input, decimals);
	return combined === null ? null : BigInt(combined).toString();
}

/** The digits of what a person typed, in units of 10^-``decimals``; null when it is not such a number. */
function baseDigits(input: string, decimals: number): string | null {
	const trimmed = input.trim();
	if (!trimmed) return null;
	const parts = trimmed.split('.');
	if (parts.length > 2) return null;
	const whole = parts[0];
	const frac = parts[1] ?? '';
	if (!/^\d+$/.test(whole) || (frac && !/^\d+$/.test(frac))) return null;
	if (frac.length > decimals) return null;
	return decimals > 0 ? whole + frac.padEnd(decimals, '0') : whole;
}

/*
 * Ratios (a quorum, a threshold, an allocation share, a tender weight, a tax rate) are integers in
 * hundred-millionths: 100 % is 100 000 000. People read and type percentages, with up to six decimals.
 */

/** 1 %, in hundred-millionths. */
export const PERCENT = 1_000_000;
/** 100 %, in hundred-millionths. */
export const ONE = 100 * PERCENT;
const PERCENT_DECIMALS = 6;

/** A ratio as the percentage a person reads, without the sign: 100 000 is "0.1", 33 333 333 is "33.333333". */
export function formatPercent(ratio: number | null | undefined): string {
	return formatUnits(ratio ?? 0, PERCENT_DECIMALS);
}

/** A percentage a person typed as a ratio; null when it is not a percentage with at most six decimals. */
export function toRatio(percent: string | number | null | undefined): number | null {
	const digits = baseDigits(String(percent ?? ''), PERCENT_DECIMALS);
	const n = digits === null ? NaN : Number(digits);
	return Number.isFinite(n) ? n : null;
}
