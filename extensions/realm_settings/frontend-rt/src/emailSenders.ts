/**
 * The realm's Email senders and the notice topics it mails (realms-gos#893): the only principals that can read
 * members' addresses. ``email_status`` reads them; ``email_configure`` takes the whole senders list and the topics,
 * and refuses what this module refuses, so that a vote is never filed for a list the realm cannot use.
 */

export type Sender = { principal: string; name: string; since?: number };

export type EmailSettings = { senders: Sender[]; topics: string[] };

export const SENDERS_MAX = 5;
export const NAME_MAX = 80;
export const TOPICS_MAX = 50;
/** The topic that stands for every notice. */
export const ALL_TOPICS = '*';

// A principal as text: base32 in groups of five, joined by dashes (the realm checks the checksum).
const PRINCIPAL = /^([a-z2-7]{5}-)*[a-z2-7]{1,5}$/;
const PRINCIPAL_MAX = 63;
// What Python's str.isprintable() refuses, which the realm applies to a sender's name.
const UNPRINTABLE = /[\p{C}\p{Zl}\p{Zp}]|[^\S ]/u;
const TOPIC = /^[\x21-\x7e]+$/;

/** The senders and topics in an ``email_status`` reply, as the panel edits them. */
export function emailSettingsOf(status: Record<string, any> | null | undefined): EmailSettings {
	const senders = Array.isArray(status?.senders) ? status.senders : [];
	const topics = Array.isArray(status?.topics) ? status.topics : [];
	return {
		senders: senders
			.filter((s: any) => typeof s?.principal === 'string')
			.map((s: any) => ({ principal: s.principal, name: String(s.name ?? ''), since: Number(s.since) || undefined })),
		topics: topics.filter((t: unknown): t is string => typeof t === 'string'),
	};
}

/** Why a sender cannot be added (a locale key), or null when it can. */
export function senderProblem(name: string, principal: string, senders: Sender[]): string | null {
	const trimmed = name.trim();
	if (!trimmed || trimmed.length > NAME_MAX || UNPRINTABLE.test(trimmed)) return 'email_sender_name_invalid';
	if (principal.length > PRINCIPAL_MAX || !PRINCIPAL.test(principal)) return 'email_sender_principal_invalid';
	if (senders.some((s) => s.principal === principal)) return 'email_sender_listed';
	if (senders.length >= SENDERS_MAX) return 'email_senders_full';
	return null;
}

/** The topics typed in a box, split on commas and spaces, each once. */
export function parseTopics(text: string): string[] {
	return [...new Set(text.split(/[\s,]+/).filter(Boolean))];
}

/** Why the realm would refuse ``topics`` (a locale key), or null. */
export function topicsProblem(topics: string[]): string | null {
	return topics.length > TOPICS_MAX || !topics.every((t) => TOPIC.test(t)) ? 'email_topics_invalid' : null;
}

/** The senders ``saved`` names that ``draft`` drops: saving raises the epoch when there is any. */
export function removedSenders(saved: EmailSettings, draft: EmailSettings): Sender[] {
	const kept = new Set(draft.senders.map((s) => s.principal));
	return saved.senders.filter((s) => !kept.has(s.principal));
}

function sameSenders(a: Sender[], b: Sender[]): boolean {
	return a.length === b.length && a.every((s, i) => s.principal === b[i].principal && s.name === b[i].name);
}

function sameTopics(a: string[], b: string[]): boolean {
	return a.length === b.length && a.every((t) => b.includes(t));
}

/** The ``email_configure`` arguments that turn ``saved`` into ``draft``: only what changed, or null for nothing. */
export function configureArgs(saved: EmailSettings, draft: EmailSettings): Record<string, unknown> | null {
	const args: Record<string, unknown> = {};
	if (!sameSenders(saved.senders, draft.senders)) {
		args.senders = draft.senders.map(({ principal, name }) => ({ principal, name }));
	}
	if (!sameTopics(saved.topics, draft.topics)) args.topics = draft.topics;
	return Object.keys(args).length ? args : null;
}

const MAIL_ERRORS: Record<string, string> = {
	email_daily_cap: 'email_error_daily_cap',
	email_no_senders: 'email_error_no_senders',
	email_test_needs_address: 'email_error_test_needs_address',
};

/** The locale key for a mail refusal the realm marks with a code ("[email_daily_cap] ..."), or null. */
export function mailErrorKey(error: string | undefined): string | null {
	const code = String(error ?? '').trim().match(/^\[(\w+)\]/)?.[1];
	return (code && MAIL_ERRORS[code]) || null;
}
