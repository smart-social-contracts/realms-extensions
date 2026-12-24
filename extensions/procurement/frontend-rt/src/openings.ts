/** The openings a reveal sends: for each sealed bid, the price and nonce sealed in it, when they match its commitment.
 *  A bid this caller cannot read, or one whose price and nonce do not match the commitment the vendor published
 *  (``payload_hash``, the sha256 of ``price:nonce``), stays sealed, with the reason the caller gives. */

export interface SealedBid {
	id: string;
	payload_hash: string;
}

export interface Opening {
	price: number;
	nonce: string;
}

export type Unopenable = 'unreadable' | 'mismatch';

export interface Unopened {
	bid: string;
	why: Unopenable;
}

export const WHY: Record<Unopenable, string> = {
	unreadable: 'could not be read here',
	mismatch: 'its price and nonce do not match its commitment',
};

/** ``bids``' openings, each read with ``read`` (null for a bid that cannot be read) and checked with ``sha256Hex``
 *  against the bid's commitment. */
export async function openingsOf<B extends SealedBid>(
	bids: B[],
	read: (bid: B) => Promise<{ price?: unknown; nonce?: unknown } | null>,
	sha256Hex: (text: string) => Promise<string>,
): Promise<{ openings: Record<string, Opening>; unopened: Unopened[] }> {
	const openings: Record<string, Opening> = {};
	const unopened: Unopened[] = [];
	for (const bid of bids) {
		let payload: { price?: unknown; nonce?: unknown } | null = null;
		try {
			payload = await read(bid);
		} catch {
			payload = null;
		}
		const { price, nonce } = payload ?? {};
		if (typeof price !== 'number' || !Number.isInteger(price) || typeof nonce !== 'string' || !nonce) {
			unopened.push({ bid: bid.id, why: 'unreadable' });
		} else if (`sha256:${await sha256Hex(`${price}:${nonce}`)}` !== bid.payload_hash) {
			unopened.push({ bid: bid.id, why: 'mismatch' });
		} else {
			openings[bid.id] = { price, nonce };
		}
	}
	return { openings, unopened };
}

/** What the page says of the bids that stay sealed, which of the two each is: "B-1 could not be read here; B-3: its
 *  price and nonce do not match its commitment". */
export function unopenedText(unopened: Unopened[]): string {
	return (Object.keys(WHY) as Unopenable[])
		.map((why) => [why, unopened.filter((u) => u.why === why).map((u) => u.bid)] as const)
		.filter(([, ids]) => ids.length)
		.map(([why, ids]) => (why === 'unreadable' ? `${ids.join(', ')} ${WHY[why]}` : `${ids.join(', ')}: ${WHY[why]}`))
		.join('; ');
}

/** The ``unopened`` of a bids_reveal call: for each bid, which of the two it is and the caller's ``reason``. */
export function unopenedReasons(unopened: Unopened[], reason: string): Record<string, string> {
	return Object.fromEntries(unopened.map((u) => [u.bid, `${WHY[u.why]}; ${reason.trim()}`]));
}
