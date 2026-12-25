/**
 * Installing by an address and a checksum, the same for an extension, a single-file codex and a layered codex: what is at
 * the address, checked against the checksum, and the one button. An address names a package's list, realms-package.json,
 * or a layered codex's change list (realms-gos, docs/architecture/trust-and-registry.md). No DOM: the tests run on node.
 */

export const PACKAGE_LIST = 'realms-package.json';
export const MAX_LIST = 64 * 1024;
export const MAX_CODE = 256 * 1024;

const HEX_64 = /^[0-9a-f]{64}$/;

export const isText = (value: unknown): value is string => typeof value === 'string';
export const isHttps = (value: unknown): value is string => isText(value) && value.startsWith('https://');
/** 64 hex digits, with or without the `sha256:` before them. */
export const hexOf = (checksum: string): string => checksum.trim().replace(/^sha256:/, '');
export const isChecksum = (checksum: string): boolean => HEX_64.test(hexOf(checksum));

/**
 * Refuses a JSON object that repeats a key, as the realm does (core/change_list.py, core/packages.py): `JSON.parse` keeps the last
 * value and a tool that kept the first would show voters something other than what the realm reads. `text` is JSON.
 */
export function rejectRepeatedKeys(text: string): void {
	const open: (Set<string> | null)[] = []; // the keys an open object has so far; null for an open array
	let expectKey = false;
	for (const [token] of text.matchAll(/"(?:[^"\\]|\\.)*"|[{}[\]:,]/g)) {
		if (token === '{' || token === '[') {
			open.push(token === '{' ? new Set() : null);
			expectKey = token === '{';
		} else if (token === '}' || token === ']') {
			open.pop();
			expectKey = false;
		} else if (token === ',') {
			expectKey = open[open.length - 1] instanceof Set;
		} else if (token === ':') {
			expectKey = false;
		} else if (expectKey) {
			const keys = open[open.length - 1] as Set<string>;
			const name = JSON.parse(token);
			if (keys.has(name)) throw new Error(`repeats the key ${name}`);
			keys.add(name);
			expectKey = false;
		}
	}
}

export type Fetched =
	| { ok: true; text: string }
	| { ok: false; reason: 'not_https' | 'unreachable' | 'too_large' | 'wrong_bytes' | 'not_text' };

/** The bytes of `response`, or null once they pass `limit`: nothing the proposer points at is read without a bound. */
async function readCapped(response: Response, limit: number): Promise<Uint8Array | null> {
	const reader = response.body?.getReader();
	if (!reader) {
		const all = new Uint8Array(await response.arrayBuffer());
		return all.length <= limit ? all : null;
	}
	const parts: Uint8Array[] = [];
	let length = 0;
	for (;;) {
		const { done, value } = await reader.read();
		if (done) break;
		length += value.length;
		if (length > limit) {
			await reader.cancel();
			return null;
		}
		parts.push(value);
	}
	const bytes = new Uint8Array(length);
	let at = 0;
	for (const part of parts) {
		bytes.set(part, at);
		at += part.length;
	}
	return bytes;
}

export async function sha256Hex(bytes: Uint8Array): Promise<string> {
	const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
	return [...digest].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * The text at `url` if it is at most `limit` bytes of UTF-8 whose SHA-256 is `sha256` (64 hex digits): a copy of what
 * the proposal pins, whoever serves it. The address is the proposer's, but the realm's pages (the host's content
 * security policy) decide which hosts a voter's browser contacts: any other is `unreachable` here.
 */
export async function fetchPinned(url: string, sha256: string, limit: number, fetcher: typeof fetch = fetch): Promise<Fetched> {
	const fetched = await fetchText(url, limit, fetcher, sha256);
	return fetched.ok ? { ok: true, text: fetched.text } : fetched;
}

/** The text at `url` and its SHA-256, which is `sha256` when that is given. */
export async function fetchText(
	url: string,
	limit: number,
	fetcher: typeof fetch = fetch,
	sha256 = '',
): Promise<{ ok: true; text: string; sha256: string } | Extract<Fetched, { ok: false }>> {
	if (!isHttps(url)) return { ok: false, reason: 'not_https' };
	let bytes: Uint8Array | null;
	try {
		const response = await fetcher(url);
		if (!response.ok) return { ok: false, reason: 'unreachable' };
		bytes = await readCapped(response, limit);
	} catch {
		return { ok: false, reason: 'unreachable' };
	}
	if (!bytes) return { ok: false, reason: 'too_large' };
	const found = await sha256Hex(bytes);
	if (sha256 && found !== sha256) return { ok: false, reason: 'wrong_bytes' };
	try {
		return { ok: true, text: new TextDecoder('utf-8', { fatal: true }).decode(bytes), sha256: found };
	} catch {
		return { ok: false, reason: 'not_text' };
	}
}

/** The file of the package at `path`, as its list gives it. */
export interface PackageFile {
	path: string;
	url: string;
	/** 64 hex digits. */
	sha256: string;
	size: number;
}

/** The files a package's list in `text`, read from `url`, gives, or null when it is not one. */
export function readPackageList(text: string, url: string): PackageFile[] | null {
	let data: any;
	try {
		data = JSON.parse(text);
		rejectRepeatedKeys(text);
	} catch {
		return null;
	}
	if (data?.kind !== 'realms-gos/package' || data.format !== 1 || !Array.isArray(data.files)) return null;
	const folder = url.split('?')[0].replace(/\/[^/]*$/, '');
	return data.files.map((file: any) => ({
		path: String(file?.path),
		url: `${folder}/${file?.path}`,
		sha256: String(file?.sha256),
		size: Number(file?.size) || 0,
	}));
}

/** The files with code or its manifest, which the realm runs and a voter reads first. */
export const codeFiles = (files: PackageFile[]): PackageFile[] =>
	files.filter((file) => file.path === 'manifest.json' || file.path.startsWith('backend/'));

export interface PackageInfo {
	kind: 'extension' | 'codex';
	name: string;
	version: string;
}

/** What the manifest in `text` says the package is, or null when it is not JSON. */
export function packageInfo(text: string): PackageInfo | null {
	try {
		const manifest = JSON.parse(text);
		return {
			kind: manifest.kind === 'codex' ? 'codex' : 'extension',
			name: String(manifest.id ?? manifest.name ?? ''),
			version: String(manifest.version ?? ''),
		};
	} catch {
		return null;
	}
}

export type Kind = 'extension' | 'codex';
export type Call = (name: string, args?: Record<string, unknown>) => Promise<any>;

/**
 * The one button. When the caller may install and the department that decides lets one person decide, the operation runs
 * and installs at once; otherwise the same install becomes a proposal, voted by the department or by the whole realm. The
 * rule is the realm's, read here only to choose between its two answers: the realm checks it again.
 */
export async function requestInstall(
	{ read, run }: { read: Call; run: Call },
	kind: Kind,
	args: Record<string, unknown>,
	proposal: { title: string; description: string },
): Promise<any> {
	const op = `${kind}_install`;
	if (await decidesAlone(read, `${kind}.install`, String(args.department ?? ''))) return run(op, args);
	return run('proposal_create', { ...proposal, action: { op, args } });
}

/** Whether the caller holds `permission` and `department` (the whole realm when it is '') needs no vote. */
export async function decidesAlone(read: Call, permission: string, department: string): Promise<boolean> {
	const me = await read('me');
	const held: string[] = me?.permissions ?? [];
	if (!held.includes('all') && !held.includes(permission)) return false;
	const decides = department || (await departmentsOf(read)).find((d) => d.is_root)?.id;
	if (!decides) return false;
	const policy = (await read('department_get', { department: decides }))?.department?.policy ?? {};
	return (policy.m ?? 1) <= 1 && (policy.n ?? 1) <= 1 && !policy.quorum && !policy.veto?.length;
}

export async function departmentsOf(read: Call): Promise<{ id: string; is_root: boolean }[]> {
	const all: { id: string; is_root: boolean }[] = [];
	for (let from: number | null = 1; from !== null; ) {
		const reply: any = await read('department_list', { from, count: 500 });
		all.push(...(reply?.departments ?? []));
		from = reply?.next ?? null;
	}
	return all;
}

/** The install job once it has ended or waits for its time, asked every `every` ms; null when it is not over in `tries`. */
export async function installOutcome(read: Call, job: string, every = 3000, tries = 100): Promise<any | null> {
	for (let i = 0; i < tries; i++) {
		const found = (await read('install_job', { job }))?.job;
		if (found && (found.status !== 'running' || found.step === 'wait')) return found;
		await new Promise((resolve) => setTimeout(resolve, every));
	}
	return null;
}
