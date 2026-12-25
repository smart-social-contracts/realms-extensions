// The realm-wide votes tab: the federal votes as federal_vote_list gives them, and the page's own URL parts.

export type FederalVote = {
	vote_id: string;
	title: string;
	deadline: unknown;
	status: string;
	/** What the vote runs if it passes, as the realm shows it: `{ op, args }`, or null when the reply holds none. */
	action: { op: string; args: Record<string, unknown> } | null;
	/** The realm's own ballot: the proposal it names as the vote's local leg, "" while it has none yet. */
	local_leg: { proposal_id: string; status: string };
};

/**
 * A row of federal_vote_list as the tab shows it, or null for one with no id. The ballot is the reply's `proposal`,
 * which the realm names: no proposal is ever taken for a vote's ballot by its title.
 */
export function federalVote(row: any): FederalVote | null {
	const id = typeof row?.id === 'string' ? row.id.trim() : '';
	if (!id) return null;
	const action = row.action && typeof row.action === 'object' ? row.action : null;
	const op = typeof action?.op === 'string' ? action.op : '';
	const title = [row.title, action?.title, op].find((t) => typeof t === 'string' && t.trim());
	return {
		vote_id: id,
		title: title ? String(title) : id,
		deadline: row.deadline,
		status: typeof row.status === 'string' && row.status ? row.status : 'open',
		action: op ? { op, args: action.args && typeof action.args === 'object' ? action.args : {} } : null,
		local_leg: { proposal_id: typeof row.proposal === 'string' ? row.proposal : '', status: '' },
	};
}

/** The number of `FV-<n>`, 0 for any other id: newest votes first. */
export function voteNumber(voteId: string): number {
	const match = String(voteId ?? '').match(/^FV-(\d+)$/);
	return match ? parseInt(match[1], 10) : 0;
}

/**
 * A part of the page's path, decoded once. A part that does not decode (`%` alone, say) is taken as it is: a link
 * never stops the page. Query values need no decoding: URLSearchParams decodes them already.
 */
export function pathPart(part: string): string {
	try {
		return decodeURIComponent(part);
	} catch {
		return part;
	}
}
