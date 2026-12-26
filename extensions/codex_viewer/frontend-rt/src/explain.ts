/**
 * What the Explain button asks the assistant.
 *
 * The chapter on screen is legislation, so the question says where it stands in the stack: a chapter the realm runs
 * *runs here*, and a chapter from a layer above is what the running one *builds on*. Never "overridden" — which rule
 * wins is settled member by member, and the Legislation tab answers that, not this question (see layers.ts).
 *
 * The question is the member's own voice, so it names the chapter only by its file, its layer and where it stands.
 * What the chapter says, the legislation it cites among it, goes in the context the assistant reads as the chapter
 * (CodexViewer.svelte, explainPrompt), never in the question.
 *
 * English, like the tree's own marks ("runs here", "builds on"), which this wording follows.
 *
 * No DOM: `explain.test.ts` runs on node.
 */

/** Where a chapter stands for the realm reading it. */
export type Standing =
	/** The realm runs it: the deepest chapter of its domain. */
	| 'runs'
	/** The realm runs a deeper chapter that builds on this one. */
	| 'builds_on'
	/** It belongs to a layer this realm does not run; it is read where that layer publishes it. */
	| 'not_run'
	/** A codex of the earlier kind that the realm installed once and does not run now. */
	| 'no_longer_run';

/** What the question says about where the chapter stands. `runsFile` is the chapter that builds on this one. */
function standingText(standing: Standing, runsFile?: string): string {
	if (standing === 'builds_on') {
		return runsFile ? `what ${runsFile} builds on` : 'what a deeper chapter builds on';
	}
	if (standing === 'not_run') return 'a layer this realm does not run';
	// Not "an earlier codex": a reverted one is usually the newer version (realms-gos api/codex.py gives a
	// package row `active`, `inactive` or `reverted`), and "earlier" would read as "older".
	if (standing === 'no_longer_run') return 'a codex this realm no longer runs';
	return 'runs here';
}

export interface ExplainQuestion {
	/** The chapter's file name, such as `eu/data_protection.py`. */
	file: string;
	/** The layer that publishes it, such as `eu`. */
	layer: string;
	standing: Standing;
	/** The chapter that builds on this one, when `standing` is `builds_on`. */
	runsFile?: string;
	/** The lines selected, when a passage is selected rather than the whole chapter. */
	range?: { startLine: number; endLine: number } | null;
	/** A calendar is dates, not rules, so it is not asked what it allows. */
	language?: 'python' | 'json';
	/**
	 * The text could not be shown because what was served for it was not the text its release pins. The question
	 * says so: the assistant is not given it, and must not take the silence for "there is nothing to say".
	 */
	unverified?: boolean;
}

/**
 * The question itself, e.g.
 * "Explain eu/data_protection.py (layer eu, runs here): what it allows, what it forbids, and why."
 */
export function explainQuestion(q: ExplainQuestion): string {
	const lines = q.range
		? q.range.startLine === q.range.endLine
			? `line ${q.range.startLine} of ${q.file}`
			: `lines ${q.range.startLine}-${q.range.endLine} of ${q.file}`
		: q.file;
	const standing = standingText(q.standing, q.runsFile);
	// A codex of the earlier kind has no layers, so it has nothing to say about one.
	const about = q.layer ? `layer ${q.layer}, ${standing}` : standing;

	const subject = q.range ? (q.range.startLine === q.range.endLine ? 'it' : 'they') : 'it';
	const asked =
		q.language === 'json'
			? `what dates ${subject} set${subject === 'it' ? 's' : ''} and what they are for`
			: subject === 'they'
				? 'what they allow, what they forbid, and why'
				: 'what it allows, what it forbids, and why';

	const question = `Explain ${lines} (${about}): ${asked}.`;
	return q.unverified
		? `${question} The text published for it did not match the digest its release pins, so it is not here.`
		: question;
}
