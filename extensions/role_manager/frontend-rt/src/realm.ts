import { Actor, HttpAgent, type Agent } from '@dfinity/agent';

export type Reply = { ok: boolean; error?: string; [key: string]: any };

const PAGE = 100;
const MAX_PAGES = 50;
const REGISTRY_WAIT_MS = 8000;
const ACCESS_REFUSAL = /^\S+ needs (\S+)$/;

/** Call a realm operation declared in the manifest; never throws. */
export async function call(
	ctx: any,
	write: boolean,
	name: string,
	args: Record<string, unknown> = {},
): Promise<Reply> {
	try {
		const reply = await (write ? ctx.run(name, args) : ctx.read(name, args));
		if (reply && typeof reply === 'object') return reply;
	} catch (e: any) {
		return { ok: false, error: e?.message || `${name} did not answer` };
	}
	return { ok: false, error: `${name} did not answer` };
}

/** Every row under ``key`` of a paged read (``from``/``count``, continued by ``next``). */
export async function readPages(
	ctx: any,
	name: string,
	key: string,
	args: Record<string, unknown> = {},
): Promise<{ rows: any[]; error: string }> {
	const rows: any[] = [];
	let from: number | null = 1;
	for (let i = 0; from != null && i < MAX_PAGES; i++) {
		const reply = await call(ctx, false, name, { ...args, from, count: PAGE });
		if (!reply.ok) return { rows, error: reply.error || `${name} was refused` };
		if (Array.isArray(reply[key])) rows.push(...reply[key]);
		from = typeof reply.next === 'number' ? reply.next : null;
	}
	return { rows, error: '' };
}

/** The permission a refusal names ("x needs perm"), or null when the reply failed for another reason. */
export function refusedPermission(error: string | undefined, fallback: string): string | null {
	if (!error) return null;
	if (error === 'sign in first') return fallback;
	return error.match(ACCESS_REFUSAL)?.[1] ?? null;
}

export async function recordedAddress(registry: string, realm: string, agent?: Agent): Promise<string> {
	const { hostname } = window.location;
	const shouldFetchRootKey = hostname === 'localhost' || hostname.endsWith('.localhost');
	const actor = Actor.createActor(
		({ IDL }) =>
			IDL.Service({
				get_realm: IDL.Func([IDL.Text], [IDL.Variant({ Ok: IDL.Record({ url: IDL.Text }), Err: IDL.Text })], ['query']),
			}),
		{ agent: agent ?? (await HttpAgent.create({ shouldFetchRootKey })), canisterId: registry },
	);
	const reply = (await actor.get_realm(realm)) as { Ok?: { url: string }; Err?: string };
	if (!reply.Ok) throw new Error(reply.Err);
	return reply.Ok.url;
}

export function webAddress(url: unknown): string {
	try {
		const { protocol, hostname, origin, pathname } = new URL(String(url));
		const local = hostname === 'localhost' || hostname === '127.0.0.1' || hostname.endsWith('.localhost');
		return protocol === 'https:' || (protocol === 'http:' && local) ? `${origin}${pathname}`.replace(/\/+$/, '') : '';
	} catch {
		return '';
	}
}

export type JoinPlace = { address: string; quarter: string; direct: boolean; error?: string };

/** Where an invitation made now is used. The portal is the one the realm's host set, never what frames or links to this page. */
export async function joinPlace(ctx: any, recorded = recordedAddress, wait = REGISTRY_WAIT_MS): Promise<JoinPlace> {
	const place = { address: window.location.origin, quarter: '', direct: false };
	const directory = await call(ctx, false, 'quarter_directory');
	if (!directory.ok) return { ...place, error: directory.error };
	const answering = directory.quarters?.[0]?.id;
	if (answering && answering !== directory.capital) place.quarter = String(answering);

	let address = webAddress((globalThis as any).__CANISTER_IDS?.portal_url);
	if (/\/r\/[^/]+$/.test(address)) return { ...place, address };
	address = '';
	const listed = await call(ctx, false, 'realm_export', { entity: 'Registry', from: 1, count: 1 });
	const registry = listed.rows?.[0]?.id;
	if (registry) {
		let timer: ReturnType<typeof setTimeout> | undefined;
		const late = new Promise<never>((_, reject) => {
			timer = setTimeout(() => reject(new Error('no answer in time')), wait);
		});
		try {
			address = webAddress(await Promise.race([recorded(registry, String(directory.capital)), late]));
		} catch (e) {
			console.warn(`registry ${registry}:`, e);
		} finally {
			clearTimeout(timer);
		}
	}
	const portal = !listed.ok || Boolean(registry || place.quarter) || window.self !== window.top;
	return address ? { ...place, address } : { ...place, direct: portal };
}

export function inviteLink({ address, quarter }: JoinPlace, code: string): string {
	return `${address}/join?${new URLSearchParams({ invite: code, ...(quarter && { quarter }) })}`;
}
