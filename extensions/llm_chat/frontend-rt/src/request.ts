// What the chat sends to the assistant with a question, and what a link to the chat fills in.

export type Focus = { uri: string; label?: string } | null;

function part(match: RegExpMatchArray | null): string | null {
	if (!match) return null;
	try {
		return decodeURIComponent(match[1]);
	} catch {
		return match[1];
	}
}

/** The codex a focus names (`realms://codex_viewer/codex/<id>`), or null. */
export function codexIdOf(uri: string | undefined): string | null {
	return uri ? part(uri.match(/^realms:\/\/codex_viewer\/codex\/([^?]+)/)) : null;
}

/** The proposal a focus names (`realms://voting/proposal/<id>`), or null. */
export function proposalIdOf(uri: string | undefined): string | null {
	return uri ? part(uri.match(/^realms:\/\/voting\/proposal\/([^?#]+)/)) : null;
}

/** A codex id as a link may name one: letters, digits, `_`, `-` and `.`, at most 64 of them. */
export const CODEX_ID = /^[A-Za-z0-9_.-]{1,64}$/;

/**
 * The question a link's `?explain=` fills in, for the member to read and send: none is sent without their click,
 * and no text of the link's own goes into it but a codex id. `codex:<id>` asks about that codex (`codex` is the
 * realm's own, as codex_status shows it), and fills in nothing when `<id>` is no codex id; `financial_statements`
 * asks about the realm's statements, which the assistant reads itself.
 */
export function explainPrefill(
	explain: string | null,
	codex?: { id?: string; version?: string } | null,
): { message: string; codexId: string | null } | null {
	if (!explain) return null;
	const [kind, id] = explain.split(':');
	if (kind === 'codex') {
		if (!id || !CODEX_ID.test(id) || explain !== `codex:${id}`) return null;
		const name = codex?.id === id ? [codex.id, codex.version].filter(Boolean).join(' ') : `codex_${id}`;
		return { message: `Please explain this codex: [${name}](/extensions/codex_viewer/${id})`, codexId: id };
	}
	if (kind === 'financial_statements') {
		return {
			message:
				"Please explain this realm's financial statements in plain language. Highlight key insights, any concerns, " +
				'and the overall financial health.',
			codexId: null,
		};
	}
	return null;
}

/**
 * The page fields of a question: the page the member is on (its focus, the proposal or codex it names, the path).
 * Sent only while the member shares the page with the assistant; without, the question goes alone. `asked` is a
 * codex the member asked about in their own question, which goes either way.
 */
export function pageFields(
	share: boolean,
	focus: Focus,
	pathname: string,
	asked: string | null,
): Record<string, unknown> {
	const out: Record<string, unknown> = {};
	if (asked) out.explain_codex_id = asked;
	if (!share || !focus) return out;
	const codexId = codexIdOf(focus.uri);
	if (codexId && !asked) out.explain_codex_id = codexId;
	const proposalId = proposalIdOf(focus.uri);
	if (proposalId) {
		out.explain_proposal_id = proposalId;
		out.page_context = { pathname, extensionId: 'voting', title: focus.label || 'Proposal', proposalId };
	}
	out.focus = { uri: focus.uri, label: focus.label };
	return out;
}
