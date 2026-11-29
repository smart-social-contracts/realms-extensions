/** One quarter of the realm, as the page lists it. */
export type Quarter = { population?: number | string | null };

/** What the realm's `realm_numbers` read answers: its proposals and votes, and (since 29 Nov 2026) how many members acted
 *  lately, its departments, its zones, its open calls for tenders and its court cases. */
export type Numbers = {
	proposals?: number;
	votes?: number;
	proposals_open?: number;
	active?: number;
	active_since?: number;
	departments?: { name: string; description?: string }[];
	zones?: { h3_index: string; name?: string }[];
	tenders_open?: number;
	cases?: number;
} | null;

const DAY = 86400;

/** The label of the "active members" figure: the last 30 days, or since when the realm's log reaches when it is less. */
export function activeLabel(activeSince: number | undefined, nowSeconds: number, days = 30): string {
	if (activeSince == null) return `Active (${days} days)`;
	if (activeSince <= nowSeconds - days * DAY + DAY) return `Active (${days} days)`;
	return `Active since ${new Date(activeSince * 1000).toISOString().slice(0, 10)}`;
}

/** Registration as a visitor reads it: open, or by invitation (the join page then asks for an invite code). */
export function registrationLabel(open: boolean): { text: string; color: string } {
	return open ? { text: 'Open', color: '#059669' } : { text: 'By invitation', color: '#b45309' };
}

/**
 * The realm's status as the page shows it: its stage, whether registration is open, its members (the populations of its
 * quarters added up), the quarters, and the realm's own count of proposals and votes. A realm that has no
 * `realm_numbers` read (an older one) answers none, so those two stay undefined and the page shows no count, rather
 * than the zero it printed when the page never asked (realms-extensions#119).
 */
export function realmStatus(realm: any, quarters: Quarter[], numbers: Numbers) {
	return {
		realm_stage: realm?.status,
		open_registration: realm?.open_registration,
		users_count: quarters.reduce((sum, q) => sum + Number(q.population || 0), 0),
		proposals_count: numbers?.proposals,
		votes_count: numbers?.votes,
		proposals_open: numbers?.proposals_open,
		active_count: numbers?.active,
		active_since: numbers?.active_since,
		tenders_open: numbers?.tenders_open,
		cases_count: numbers?.cases,
		quarters,
	};
}
