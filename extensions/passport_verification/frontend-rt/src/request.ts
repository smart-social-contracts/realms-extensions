/**
 * The passport check with ic-passport-proof, through the realm.
 *
 * The realm is the requester: `identity_submit` with the issuer and an empty `ref` makes the request at the
 * passport registry and answers with its link (`ipp://request?c=…&r=…`), the QR code the member scans with the
 * ic-passport-proof app. `identity_submit` again with that `ref` has the realm read the answer: verified, rejected,
 * or still pending while the phone works. The realm checks the answer itself; no reviewer is involved.
 */

export const ISSUER = 'ic-passport-proof';
export const KIND = 'passport';
export const APP_URL = 'https://github.com/smart-social-contracts/ic-passport-proof/releases';
const LINK_PREFIX = 'ipp://request?';

export type Outcome =
	| { state: 'pending'; identity: string; ref: string }
	| { state: 'verified'; identity: string }
	| { state: 'rejected'; identity: string; answer: string }
	| { state: 'error'; error: string };

/** The arguments of `identity_submit`: an empty `ref` asks, the request's link checks. */
export function submitArgs(ref = ''): { kind: string; issuer: string; ref: string } {
	return { kind: KIND, issuer: ISSUER, ref };
}

/** What the realm's reply to `identity_submit` means for the page. `ref` is the link the page already shows. */
export function interpret(reply: unknown, ref = ''): Outcome {
	const r = (reply ?? {}) as Record<string, unknown>;
	if (r.ok !== true) {
		const error = typeof r.error === 'string' && r.error ? r.error : 'The realm did not answer.';
		return { state: 'error', error };
	}
	const identity = typeof r.identity === 'string' ? r.identity : '';
	if (r.status === 'verified') return { state: 'verified', identity };
	if (r.status === 'rejected') {
		return { state: 'rejected', identity, answer: typeof r.answer === 'string' ? r.answer : '' };
	}
	const link = typeof r.ref === 'string' && r.ref ? r.ref : ref;
	if (r.status === 'pending' && isRequestLink(link)) return { state: 'pending', identity, ref: link };
	return { state: 'error', error: 'The realm gave no request to scan.' };
}

export function isRequestLink(link: unknown): link is string {
	return typeof link === 'string' && link.startsWith(LINK_PREFIX);
}

/** The QR code image of `link`. */
export function qrImageUrl(link: string, size = 220): string {
	return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&margin=8&data=${encodeURIComponent(link)}`;
}

/** Why an answer was not a verification, in the member's words. */
export function rejectedReason(answer: string): string {
	if (answer === 'Expired') return 'The request expired before the phone answered.';
	if (answer === 'Superseded') return 'A newer answer from the same passport replaced this one.';
	return 'The phone could not prove the passport.';
}

export function requestGoHome(ctx: { host?: { dispatch?: (action: { type: string }) => void } }): void {
	ctx.host?.dispatch?.({ type: 'navigate.home' });
}
