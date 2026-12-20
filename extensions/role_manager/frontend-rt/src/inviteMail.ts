/**
 * Emailing a join link (realms-gos#893). The realm keeps neither the recipient nor the code: the browser encrypts
 * ``{"to", "code"}`` with vetKeys IBE for the identity ``email-senders:<epoch>``, under the realm's
 * ``crypto_public_key``, so that only the realm's Email senders can open it. ``email_invite_send`` keeps the ciphertext
 * for them; they mail the link with their fixed text, and only if the code is the invite's.
 */
import { DerivedPublicKey, IbeCiphertext, IbeIdentity, IbeSeed } from '@dfinity/vetkeys';
import type { Reply } from './realm';

export type Call = (write: boolean, name: string, args?: Record<string, unknown>) => Promise<Reply>;

/** The longest address mail can be sent to (RFC 5321 path limit). */
export const ADDRESS_MAX = 254;

// One plain address, as the sending program takes it (realms-email-worker plainAddress): none of the characters that
// would let a mail library read it as several recipients or a display name.
const ADDRESS = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]+$/;
const CONTROL = /[\u0000-\u001f\u007f]/;

/** ``text`` as an address the senders can mail: trimmed and lower-cased, or null when it is not one. */
export function normalizeAddress(text: string): string | null {
	const address = text.trim().toLowerCase();
	return address.length <= ADDRESS_MAX && ADDRESS.test(address) && !CONTROL.test(address) ? address : null;
}

/** The IBE identity whose key the Email senders of ``epoch`` hold. */
export function sendersIdentity(epoch: number): Uint8Array {
	return new TextEncoder().encode(`email-senders:${epoch}`);
}

export function hexToBytes(hex: string): Uint8Array {
	return Uint8Array.from(hex.match(/../g) ?? [], (byte) => parseInt(byte, 16));
}

export function bytesToHex(bytes: Uint8Array): string {
	return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/** ``{to, code}`` encrypted for the senders of ``epoch`` under the realm's public key (hex), as hex. */
export function sealInvite(publicKeyHex: string, epoch: number, to: string, code: string): string {
	const dpk = DerivedPublicKey.deserialize(hexToBytes(publicKeyHex));
	const message = new TextEncoder().encode(JSON.stringify({ to, code }));
	return bytesToHex(
		IbeCiphertext.encrypt(dpk, IbeIdentity.fromBytes(sendersIdentity(epoch)), message, IbeSeed.random()).serialize(),
	);
}

/** The code the realm marks a refusal with ("[email_daily_cap] ..."), or null. */
function errorCode(error: string | undefined): string | null {
	return String(error ?? '').trim().match(/^\[(\w+)\]/)?.[1] ?? null;
}

const REFUSALS: Record<string, string> = {
	email_daily_cap: 'invite_email_daily_cap',
	email_no_senders: 'invite_email_no_senders',
	email_epoch_changed: 'invite_email_epoch_changed',
};

/** The locale key that words a refusal of ``emailInvitation``, or null for one shown as the realm gave it. */
export function refusalKey(error: string | undefined): string | null {
	if (String(error ?? '').includes('this invite cannot be used')) return 'invite_email_unusable';
	return REFUSALS[errorCode(error) ?? ''] ?? null;
}

/**
 * Have the Email senders mail ``invite``'s join link to ``to``. The ciphertext is for the realm's current epoch; when
 * the senders change between reading it and sending, it is sealed again once for the new one.
 */
export async function emailInvitation(call: Call, invite: { id: string; code: string }, to: string): Promise<Reply> {
	const key = await call(true, 'crypto_public_key');
	if (!key.ok) return key;
	let reply: Reply = { ok: false, error: 'email_status did not answer' };
	for (let attempt = 0; attempt < 2; attempt++) {
		const status = await call(false, 'email_status');
		if (!status.ok) return status;
		const epoch = Number(status.epoch);
		const ciphertext = sealInvite(String(key.public_key), epoch, to, invite.code);
		reply = await call(true, 'email_invite_send', { invite: invite.id, ciphertext, epoch });
		if (errorCode(reply.error) !== 'email_epoch_changed') return reply;
	}
	return reply;
}
