import { formatAmount, type Amount } from '../../../_shared/frontend/units.ts';

/** ``raw`` base units of ``symbol`` as the page shows money: ``decimals`` places from the token, at most four read.
 *  ``raw`` is a number or a string of digits, as the realm replies it, or a sum; every digit is kept. */
export function formatMoney(raw: Amount, decimals: number, symbol: string): string {
	return `${formatAmount(raw, decimals, 4)} ${symbol}`;
}
