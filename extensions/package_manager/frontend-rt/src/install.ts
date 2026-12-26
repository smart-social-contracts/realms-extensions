// What the page says before it installs a package from the file registry, and after.
//
// The confirmation is made from the manifest the registry serves for that version at that moment: not from the
// package the realm then fetches and installs, which the page does not see. It says so, and calls nothing verified
// or approved. After a direct install, the realm's own row is compared with what the confirmation showed.

export type Kind = 'extension' | 'codex';

/** How long a name or a text from a manifest may be in the confirmation. */
export const TEXT_MAX = 120;
/** At most this many declared operations are listed one by one. */
export const OPERATIONS_SHOWN = 40;

// Characters that show as nothing, or turn the text around them.
const HIDDEN = new Set([0x061c, 0x00ad, 0x200b, 0x200c, 0x200d, 0x200e, 0x200f, 0x202a, 0x202b, 0x202c, 0x202d,
	0x202e, 0x2060, 0x2066, 0x2067, 0x2068, 0x2069, 0xfeff]);

/**
 * `value` as text the confirmation can show: each control or unseen character written as \u{...}, on one line, cut
 * to `max` characters. Anything that is not a string or a number shows as nothing.
 */
export function visible(value: unknown, max = TEXT_MAX): string {
	if (typeof value !== 'string' && typeof value !== 'number') return '';
	let out = '';
	for (const ch of String(value)) {
		const code = ch.codePointAt(0)!;
		const unseen = code < 0x20 || (code >= 0x7f && code <= 0x9f) || HIDDEN.has(code) || (code >= 0xd800 && code <= 0xdfff);
		out += unseen ? `\\u{${code.toString(16).toUpperCase().padStart(4, '0')}}` : ch;
	}
	return out.length > max ? `${out.slice(0, max - 1)}…` : out;
}

/** The registry's path of a version's manifest: `<prefix>/<id>/<version>/manifest.json`, each part encoded. */
export function manifestPath(prefix: string, id: string, version: string): string {
	return `/${prefix}/${encodeURIComponent(id)}/${encodeURIComponent(version)}/manifest.json`;
}

/** The realm operations a manifest declares, as it lists them: strings only, each once, in its order. */
export function declaredOperations(manifest: unknown): string[] {
	const ops = (manifest as any)?.operations;
	if (!Array.isArray(ops)) return [];
	return [...new Set(ops.filter((op): op is string => typeof op === 'string'))];
}

/**
 * The id a manifest names itself by, as the realm reads it when it checks a package (api/extensions.py,
 * the_package_asked_for): an extension's first of `name` and `id` that it has, a codex's `id`.
 */
function manifestId(manifest: Record<string, unknown>, kind: Kind): unknown {
	if (kind === 'extension' && 'name' in manifest) return manifest.name;
	return manifest.id;
}

/**
 * Why the confirmation cannot offer the install of `id` at `version`, or null: the registry's manifest could not be
 * read, is not a record, or names another package or another version.
 */
export function manifestProblem(manifest: unknown, kind: Kind, id: string, version: string): string | null {
	if (manifest == null) return "The registry's copy of this version's manifest could not be read.";
	if (typeof manifest !== 'object' || Array.isArray(manifest)) return "The registry's copy of this version's manifest is not a record.";
	const named = manifestId(manifest as Record<string, unknown>, kind);
	if (named !== id) {
		return `The registry's copy of this version's manifest names the package "${visible(named)}", not "${visible(id)}".`;
	}
	const v = (manifest as any).version;
	if (v !== version) return `The registry's copy of this version's manifest is version "${visible(v)}", not "${visible(version)}".`;
	return null;
}

export type Shown = { kind: Kind; id: string; version: string; operations: string[] };

export type Dialog = {
	title: string;
	body: string;
	/** Whether the dialog offers the install; false when the manifest cannot be shown as the package named. */
	canInstall: boolean;
	/** What the dialog showed, to compare with the realm's row after a direct install. */
	shown: Shown | null;
};

/** The confirmation of installing (or, with `from`, updating to) `version` of package `id` of `kind`. */
export function installDialog(kind: Kind, id: string, version: string, manifest: unknown, from = ''): Dialog {
	const what = kind === 'codex' ? 'codex' : 'extension';
	const title = from
		? `Update the ${what} ${visible(id, 60)} from v${visible(from, 30)} to v${visible(version, 30)}?`
		: `Install the ${what} ${visible(id, 60)} v${visible(version, 30)}?`;
	const problem = manifestProblem(manifest, kind, id, version);
	if (problem) {
		return { title, body: `${problem} It is not installed from here.`, canInstall: false, shown: null };
	}
	const m = manifest as Record<string, unknown>;
	const operations = declaredOperations(m);
	const lines = [`Kind: ${what}. Package: ${visible(id)}. Version: ${visible(version)}.`];
	const author = visible(m.author);
	if (author) lines.push(`Author, as the manifest names it: ${author}.`);
	if (kind === 'codex') {
		lines.push(
			"A codex holds the realm's laws: installing this one replaces the realm's laws with it, and it becomes the " +
				'active codex. The codex it replaces is kept to revert to.',
		);
	}
	if (operations.length) {
		const listed = operations.slice(0, OPERATIONS_SHOWN).map((op) => visible(op, 60));
		const more = operations.length - listed.length;
		lines.push(
			`Realm operations declared in the registry's copy of this version (${operations.length}): ` +
				`${listed.join(', ')}${more > 0 ? `, and ${more} more` : ''}.`,
		);
	} else if (kind === 'extension') {
		lines.push("The registry's copy of this version declares no realm operations.");
	}
	lines.push(
		"This is what the registry serves for this version now, not a check of the package the realm installs. If the " +
			"realm's policy needs a vote, a proposal is filed instead of the install.",
	);
	return { title, body: lines.join('\n\n'), canInstall: true, shown: { kind, id, version, operations } };
}

/**
 * How the realm's own row of a package it installed differs from what the confirmation showed: each difference in
 * words, none when they agree. The row is `{ id, version, operations }`; a codex's row carries no operations.
 */
export function rowDifferences(shown: Shown, row: { id?: unknown; version?: unknown; operations?: string[] } | null): string[] {
	if (!row) return [`The realm lists no ${shown.kind} ${visible(shown.id)} after the install.`];
	const out: string[] = [];
	if (row.id !== shown.id) out.push(`The realm names the package "${visible(row.id)}", not "${visible(shown.id)}".`);
	if (row.version !== shown.version) out.push(`The realm installed version "${visible(row.version)}", not "${visible(shown.version)}".`);
	if (shown.kind === 'extension') {
		const installed = new Set(row.operations ?? []);
		const added = [...installed].filter((op) => !shown.operations.includes(op));
		const dropped = shown.operations.filter((op) => !installed.has(op));
		if (added.length) out.push(`It declares operations the confirmation did not show: ${added.map((op) => visible(op, 60)).join(', ')}.`);
		if (dropped.length) out.push(`It does not declare operations the confirmation showed: ${dropped.map((op) => visible(op, 60)).join(', ')}.`);
	}
	return out;
}
