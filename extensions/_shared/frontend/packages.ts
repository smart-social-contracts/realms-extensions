/**
 * Installing by an address and a checksum, the same for an extension, a single-file codex and a layered codex: what is at
 * the address, checked against the checksum, and the one button. An address names a package's list, realms-package.json,
 * or a layered codex's change list (realms-gos, docs/architecture/trust-and-registry.md). No DOM: the tests run on node.
 */

export const PACKAGE_LIST = 'realms-package.json';
export const MAX_LIST = 64 * 1024;
export const MAX_CODE = 256 * 1024;

const HEX_64 = /^[0-9a-f]{64}$/;

/** The longest address the realm fetches. */
export const MAX_ADDRESS = 2048;

export const isText = (value: unknown): value is string => typeof value === 'string';

/**
 * Whether `value` is an address the realm fetches: `https://`, printable ASCII with no space and no backslash (which a
 * browser reads as `/`), at most MAX_ADDRESS characters, a host, and no user or password before it (nothing up to `@` in
 * the part before the first `/`, `?` or `#`).
 */
export function isHttps(value: unknown): value is string {
	if (!isText(value) || value.length > MAX_ADDRESS || !/^[\x21-\x5b\x5d-\x7e]+$/.test(value) || !value.startsWith('https://')) {
		return false;
	}
	const authority = value.slice('https://'.length).split(/[/?#]/, 1)[0];
	return authority !== '' && !authority.includes('@');
}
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

/** The most levels of objects and arrays a package's list or manifest nests, the top-level one counting as 1. */
export const MAX_DEPTH = 100;

/** A number of a JSON text, where it stands (keys and indexes from the top) and how it is written. */
export interface NumberAt {
	path: (string | number)[];
	lexeme: string;
}

const TOKEN = /"(?:[^"\\]|\\.)*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null|[{}[\]:,]/g;
const INTEGER = /^-?(?:0|[1-9]\d*)$/;

/** Whether `text` holds a surrogate that is not half of a pair: no text, and no UTF-8 bytes to hash. */
function loneSurrogate(text: string): boolean {
	for (let i = 0; i < text.length; i++) {
		const unit = text.charCodeAt(i);
		if (unit >= 0xd800 && unit <= 0xdbff) {
			const next = text.charCodeAt(i + 1);
			if (next >= 0xdc00 && next <= 0xdfff) i++;
			else return true;
		} else if (unit >= 0xdc00 && unit <= 0xdfff) {
			return true;
		}
	}
	return false;
}

/**
 * The numbers of the JSON text `text`, or an Error for what the realm refuses in a package's list and its manifest
 * (docs/architecture/trust-and-registry.md, realms-gos): text that is not JSON (NaN and Infinity are not), a number that is
 * not finite (1e400), a key given twice in one object, a lone surrogate in a string, more than MAX_DEPTH levels of
 * objects and arrays. `JSON.parse` reads 1.0 as 1, so the numbers come with how they are written.
 */
export function scanJson(text: string): NumberAt[] {
	JSON.parse(text);
	type Frame = { keys: Set<string>; key: string; expectKey: boolean } | { index: number };
	const open: Frame[] = [];
	const numbers: NumberAt[] = [];
	const here = () => open.map((frame) => ('keys' in frame ? frame.key : frame.index));
	for (const [token] of text.matchAll(TOKEN)) {
		const top = open[open.length - 1];
		if (token === '{' || token === '[') {
			if (open.length >= MAX_DEPTH) throw new Error(`nests deeper than ${MAX_DEPTH} levels`);
			open.push(token === '{' ? { keys: new Set(), key: '', expectKey: true } : { index: 0 });
		} else if (token === '}' || token === ']') {
			open.pop();
		} else if (token === ',') {
			if (top && 'keys' in top) top.expectKey = true;
			else if (top) top.index++;
		} else if (token === ':') {
			if (top && 'keys' in top) top.expectKey = false;
		} else if (token.startsWith('"')) {
			const value: string = JSON.parse(token);
			if (loneSurrogate(value)) throw new Error('holds a lone surrogate');
			if (top && 'keys' in top && top.expectKey) {
				if (top.keys.has(value)) throw new Error(`repeats the key ${value}`);
				top.keys.add(value);
				top.key = value;
			}
		} else if (token !== 'true' && token !== 'false' && token !== 'null') {
			if (!Number.isFinite(Number(token))) throw new Error(`${token} is no finite number`);
			numbers.push({ path: here(), lexeme: token });
		}
	}
	return numbers;
}

/** Whether the number at `path` of `numbers` is written as a whole number: 412, not 412.0 or 4.12e2. */
const writtenWhole = (numbers: NumberAt[], path: (string | number)[]): boolean =>
	numbers.some((n) => n.path.length === path.length && n.path.every((part, i) => part === path[i]) && INTEGER.test(n.lexeme));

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
		// `ignoreBOM` keeps a byte order mark in the text, as the realm does: it takes such a file for no JSON.
		return { ok: true, text: new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes), sha256: found };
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

const MAX_FILES = 300;

/** Whether `part` can be one part of a path, as the realm's packages.safe takes it: an id, a version, a folder or a
 *  file's name, of letters, digits and `. _ - @ +`, not dots only. */
export const isSafePart = (part: unknown): part is string => isText(part) && /^[\w.@+-]+$/.test(part) && !/^\.+$/.test(part);

/** Whether `path` can name a file of a package: no empty part, none of dots only (`..`), no character an address escapes. */
const isPath = (path: unknown): path is string => isText(path) && path.split('/').every(isSafePart);

/**
 * The files a package's list in `text`, read from `url`, gives, or null when it is not one. It refuses what the realm
 * does (core/packages.py, parse, and the set in docs/architecture/trust-and-registry.md): what it cannot read, it does not
 * show, and the realm reads it again.
 */
export function readPackageList(text: string, url: string): PackageFile[] | null {
	let data: any;
	let numbers: NumberAt[];
	try {
		data = JSON.parse(text);
		numbers = scanJson(text);
	} catch {
		return null;
	}
	// `format` and each `size` are whole numbers as written: the realm takes 1.0, true or 412.0 for none.
	if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
	if (data.kind !== 'realms-gos/package' || data.format !== 1 || !writtenWhole(numbers, ['format'])) return null;
	if (!Array.isArray(data.files)) return null;
	const listed: any[] = data.files;
	const paths = new Set(listed.map((file) => file?.path));
	if (listed.length > MAX_FILES || paths.size !== listed.length || !paths.has('manifest.json')) return null;
	const sound = (file: any, i: number) =>
		file && typeof file === 'object' && !Array.isArray(file) && isPath(file.path) && isText(file.sha256) &&
		HEX_64.test(file.sha256) && Number.isInteger(file.size) && file.size >= 0 && writtenWhole(numbers, ['files', i, 'size']);
	if (!listed.every(sound)) return null;
	const folder = url.split('?')[0].replace(/\/[^/]*$/, '');
	return listed.map(({ path, sha256, size }) => ({ path, url: `${folder}/${path}`, sha256, size }));
}

/** The files with code or its manifest, which the realm runs and a voter reads first. */
export const codeFiles = (files: PackageFile[]): PackageFile[] =>
	files.filter((file) => file.path === 'manifest.json' || file.path.startsWith('backend/'));

export interface PackageInfo {
	kind: 'extension' | 'codex';
	name: string;
	version: string;
	/** An extension's: `sandboxed` when its manifest says so, else `page`: the realm runs it in its own page. */
	runtime?: 'sandboxed' | 'page';
	/** An extension's realm operations and profiles, as its manifest lists them; null when that is not a list of text,
	 *  which the realm does not install. */
	operations?: string[] | null;
	profiles?: string[] | null;
}

/** A manifest's list of text at `key`: [] when it gives none, null when it gives something else. */
const textList = (manifest: Record<string, unknown>, key: string): string[] | null => {
	const value = manifest[key];
	if (value === undefined) return [];
	return Array.isArray(value) && value.every(isText) ? value : null;
};

/** Whether Python takes `value` for true, as the realm reads `id or name`: an empty list or object is false there. */
const pythonTrue = (value: unknown): boolean =>
	Array.isArray(value) ? value.length > 0 : value && typeof value === 'object' ? Object.keys(value).length > 0 : !!value;

/**
 * What the manifest in `text` says the package is, or null when it names none the realm installs. Its name is the realm's
 * (api/installs.py, manifest_of): an extension's `id or name`, where an empty id is no id; a codex's `id`, and only that.
 */
export function packageInfo(text: string): PackageInfo | null {
	try {
		const manifest = JSON.parse(text);
		scanJson(text); // what the realm refuses of a manifest, as of a list
		if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) return null;
		const given = (value: unknown): value is string => isText(value) && value !== '';
		const codex = manifest.kind === 'codex';
		const name = codex ? manifest.id : pythonTrue(manifest.id) ? manifest.id : manifest.name;
		if (!given(name) || !given(manifest.version)) return null;
		if (codex) return { kind: 'codex', name, version: manifest.version };
		return {
			kind: 'extension',
			name,
			version: manifest.version,
			runtime: manifest.runtime === 'sandboxed' ? 'sandboxed' : 'page',
			operations: textList(manifest, 'operations'),
			profiles: textList(manifest, 'profiles'),
		};
	} catch {
		return null;
	}
}

export type Kind = 'extension' | 'codex';
export type Call = (name: string, args?: Record<string, unknown>) => Promise<any>;

/**
 * Whether the realm installs a package by an address, or null when it does not answer. One of an earlier release (0.8.2)
 * does not, and knows no `install_job`: it installs an extension by name and version only, and takes the address of any
 * codex for a change list's.
 */
export async function installsByAddress(read: Call): Promise<boolean | null> {
	const reply = await read('install_job', { job: '' });
	return reply ? !String(reply.error ?? '').startsWith('unknown operation') : null;
}

/**
 * The one button. Whoever holds the permission calls the operation, and the realm says in its reply what it did: it
 * installs at once where one person decides, and otherwise files the `proposal` itself, with the department that votes.
 * Anyone else proposes the same install, to the department chosen or to the whole realm.
 */
export async function requestInstall(
	{ read, run }: { read: Call; run: Call },
	kind: Kind,
	args: Record<string, unknown>,
	proposal: { title: string; description: string },
): Promise<any> {
	const op = `${kind}_install`;
	const held: string[] = (await read('me'))?.permissions ?? [];
	if (held.includes('all') || held.includes(`${kind}.install`)) return run(op, args);
	const votes = args.department ? { department: args.department } : {};
	return run('proposal_create', { ...proposal, ...votes, action: { op, args } });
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

/**
 * The install job once it has ended or waits for its time, asked every `every` ms until `signal` says the page is gone;
 * null when it is not over in `tries`, or when the realm does not tell (one of an earlier release knows no `install_job`).
 */
export async function installOutcome(read: Call, job: string, signal: AbortSignal, every = 3000, tries = 100): Promise<any | null> {
	for (let i = 0; i < tries && !signal.aborted; i++) {
		const reply = await read('install_job', { job });
		if (reply?.ok === false) return null;
		const found = reply?.job;
		if (found && (found.status !== 'running' || found.step === 'wait')) return found;
		await new Promise((resolve) => setTimeout(resolve, every));
	}
	return null;
}
