/**
 * What a codex_install proposal would put in place, as the realm describes it: proposal_get's `install`, built by the
 * branch the install itself takes. The page shows these lines, as text, in place of its own reading of the action's
 * arguments; a realm that sends none (an older one) gets the page's own reading.
 */
export interface InstallLine {
	label: string;
	value: string;
}

/** The realm's lines, or null when it sends none or sends them in another shape. */
export function installLinesOf(install: unknown): InstallLine[] | null {
	if (!Array.isArray(install) || install.length === 0) return null;
	const lines: InstallLine[] = [];
	for (const line of install) {
		if (!line || typeof line !== 'object') return null;
		const { label, value } = line as Record<string, unknown>;
		if (typeof label !== 'string' || !label || typeof value !== 'string') return null;
		lines.push({ label, value });
	}
	return lines;
}

/**
 * Whether the realm's lines name every one of `texts`: the page shows what it reads at an address of the action (the
 * change list, the release) only when the realm says that is what it installs.
 */
export function linesName(lines: InstallLine[], ...texts: string[]): boolean {
	return texts.every((text) => text !== '' && lines.some((line) => line.value.includes(text)));
}
