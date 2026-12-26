/** Who an act is about, as a confirmation and a proposal's title name them: the principal first, which no member chooses,
 *  and the nickname, which any member chooses for themselves, after it. */

/** The marks that turn text around (U+202A to U+202E, U+2066 to U+2069) and the zero-width ones: a nickname read beside
 *  a principal does not reorder or hide it. */
const UNSEEN = /[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g;

/** A nickname as it is shown beside a principal: without the marks that reorder or hide text, trimmed. */
export function plainNickname(nickname: string | null | undefined): string {
	return String(nickname ?? '').replace(UNSEEN, '').trim();
}

/** ``principal``, then its nickname in brackets when it has one: "abc-123 (Ada)". */
export function whom(principal: string, nickname?: string | null): string {
	const shown = plainNickname(nickname);
	return shown ? `${principal} (${shown})` : principal;
}

/** Whether another member than ``principal`` goes by the same nickname, which a reader could take for this one. */
export function nicknameShared(principal: string, nickname: string | null | undefined, members: { principal: string; nickname?: string | null }[]): boolean {
	const shown = plainNickname(nickname).toLowerCase();
	return !!shown && members.some((m) => m.principal !== principal && plainNickname(m.nickname).toLowerCase() === shown);
}
