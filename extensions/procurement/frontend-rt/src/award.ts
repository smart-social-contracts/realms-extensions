/** The price a bid seals and the award that contracts it (ggg I-PRC-3): the realm signs the contract of an award for the
 *  price sealed in the bid, in its currency's base units, whatever the bid's own text says. */

import { moneyArg, toBaseUnits, type Amount } from '../../../_shared/frontend/units.ts';
import { money } from './contracts.ts';

/** The price a bid seals: what the vendor typed, in tokens of the realm's currency with at most ``decimals`` places after
 *  a dot and no grouping ("1500.50"), as base units; null for anything else ("1.000,50", "100 EUR", ""). */
export function sealedPrice(text: string, decimals: number): number | string | null {
	const base = toBaseUnits(text, decimals);
	return base === null ? null : moneyArg(base);
}

/** How a person types a price the page seals: "1500.50", with at most ``decimals`` places. */
export function priceHint(symbol: string, decimals: number): string {
	const example = decimals > 0 ? `1500.${'5'.padEnd(Math.min(decimals, 2), '0')}` : '1500';
	return `Enter the price in ${symbol || 'the realm currency'} as a number with a dot for decimals (at most ${decimals}), such as ${example}`;
}

export interface AwardBid {
	id: string;
	vendor: string;
	lot?: string;
	sealed: boolean;
	score?: number | null;
	price?: Amount;
}

/** The bid an award goes to: ``chosen``, or else the best-scored revealed bid of ``lot`` ("" on a tender without lots),
 *  the first of them when several score the same, as the realm picks it. */
export function awardee(bids: AwardBid[], lot: string, chosen = ''): AwardBid | undefined {
	const open = bids.filter((bid) => !bid.sealed && (bid.lot ?? '') === lot);
	if (chosen) return open.find((bid) => bid.id === chosen);
	return open.reduce<AwardBid | undefined>((best, bid) => (best && Number(best.score ?? 0) >= Number(bid.score ?? 0) ? best : bid), undefined);
}

/** Why the page names no bid for an award: the bid chosen is not a revealed one (of ``lot``), or there is none. */
export function noAwardee(lot: string, chosen = ''): string {
	if (chosen) return `Bid ${chosen} is not a revealed bid${lot ? ` of lot ${lot}` : ''}: choose another`;
	return lot ? `Lot ${lot} has no revealed bid to award` : 'There is no revealed bid to award';
}

/** The arguments of tender_award for the ``bid`` the officer confirmed: it is always named, so that the realm awards that
 *  bid or refuses, never another one it would pick by the scores of that moment. */
export function awardArgs(tender: string, bid: AwardBid, lot = '', justification = ''): Record<string, string> {
	return { tender, bid: bid.id, ...(lot ? { lot } : {}), ...(justification.trim() ? { justification: justification.trim() } : {}) };
}

/** What an award's confirmation says: which bid of which vendor it goes to, and the price of the contract it signs, with
 *  its unit. */
export function awardConfirmation(tender: string, bid: AwardBid, symbol: string, decimals: number, lot = '', locale?: string): string {
	const price = bid.price == null || bid.price === '' ? 'no price' : money(bid.price, symbol, decimals, locale);
	const part = lot ? `lot ${lot} of ${tender}` : tender;
	return `Award ${part} to ${bid.vendor} (bid ${bid.id}). The realm signs a contract with ${bid.vendor} worth ${price}: the price sealed in the bid, whatever its text says.`;
}
