/**
 * A member's own disputes: those they filed and those against a party they act for, with or without a description,
 * as the realm's dispute_list_mine gives them. An older realm has no dispute_list_mine: there they are the disputes
 * whose description the member holds a key to, which leaves out any filed without one.
 */

/** A realm read's reply as the realm gives it: ``ok``, and ``error`` when it refused. */
export type RawRead = (name: string, args: Record<string, unknown>) => Promise<any>;

const PAGE = 500;

/** The member's disputes, page by page, up to ``most``. ``scopePrefix`` is the start of their dispute key scopes
 *  (``user:<principal>:dispute:``), for an older realm; empty when the member is not known. A refusal is thrown. */
export async function myDisputes(read: RawRead, scopePrefix: string, most = 5000): Promise<any[]> {
	const found: any[] = [];
	let from: number | null = 1;
	while (from != null && found.length < most) {
		const reply = await read('dispute_list_mine', { from, count: PAGE });
		if (!reply?.ok) {
			if (/unknown operation/.test(String(reply?.error ?? ''))) return byKeys(read, scopePrefix);
			throw new Error(reply?.error || 'dispute_list_mine was refused');
		}
		found.push(...(reply.disputes ?? []));
		from = typeof reply.next === 'number' ? reply.next : null;
	}
	return found;
}

/** On an older realm: the dispute scopes the member holds a key at, each dispute read with dispute_get. */
export async function byKeys(read: RawRead, prefix: string): Promise<any[]> {
	if (!prefix) return [];
	const ids: string[] = [];
	let from: number | null = 1;
	for (let i = 0; from != null && i < 10; i++) {
		const res = await read('crypto_scopes', { from, count: PAGE });
		for (const s of (res?.ok ? (res.scopes ?? []) : []) as unknown[]) {
			if (typeof s === 'string' && s.startsWith(prefix)) ids.push(s.slice(prefix.length));
		}
		from = res?.ok && typeof res.next === 'number' ? res.next : null;
	}
	const got = await Promise.all(ids.map((id) => read('dispute_get', { dispute: id })));
	return got.filter((r) => r?.ok && r.dispute).map((r) => r.dispute);
}
