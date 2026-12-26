// What the vault page says about a payment: its amount, whom it goes to, and what came of it.
import { formatAmount as exactAmount, units, type Amount } from '../../../_shared/frontend/units.ts';

/** `raw` base units of a token of `decimals`, read in tokens: at most 8 decimals, and no more than the token has. */
export function formatAmount(raw: Amount, decimals: number): string {
	const exact = units(raw);
	const shown = Math.min(decimals, 8);
	// Above 2^53 a Number would round the last digits: those are shown by the exact formatter.
	if (exact > BigInt(Number.MAX_SAFE_INTEGER) || exact < -BigInt(Number.MAX_SAFE_INTEGER)) {
		return exactAmount(exact, decimals, shown);
	}
	return (Number(exact) / Math.pow(10, decimals)).toLocaleString(undefined, {
		minimumFractionDigits: Math.min(2, shown),
		maximumFractionDigits: shown,
	});
}

// Characters that change the direction text is drawn in, or hide: a nickname is shown without them.
const HIDDEN = /[\u061c\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g;

/** A member's self-chosen nickname as the page shows it: one line, without direction or hidden characters. */
export function plainName(nickname: string): string {
	return String(nickname ?? '')
		.replace(HIDDEN, '')
		.replace(/\s+/g, ' ')
		.trim();
}

/**
 * Whom a payment goes to, principal first: the nickname is the member's own choice, so it only follows, quoted, and
 * a nickname another member also uses is flagged.
 */
export function recipientText(principal: string, labels: Record<string, string>): string {
	const name = plainName(labels[principal] ?? '');
	if (!name) return principal;
	const shared = Object.entries(labels).some(
		([other, label]) => other !== principal && plainName(label).toLowerCase() === name.toLowerCase(),
	);
	return `${principal} ("${name}"${shared ? ', a name another member also uses' : ''})`;
}

export type Outcome = { tone: 'success' | 'info' | 'warning' | 'error'; text: string };

/**
 * What came of transfer_create, by the status the realm answers. Each status is named: `unconfirmed` means the ledger
 * gave no clear answer and the money may have left, so the payment must not be sent again; any status this page does
 * not know is shown as the realm gives it.
 */
export function transferOutcome(reply: any, sent: string, recipient: string): Outcome {
	const id = String(reply?.transfer ?? '');
	if (reply?.proposal) {
		return {
			tone: 'info',
			text: `Submitted for a vote as proposal ${reply.proposal}. The payment is made once it is approved.`,
		};
	}
	const status = String(reply?.status ?? '');
	switch (status) {
		case 'completed':
			return { tone: 'success', text: `Sent ${sent} to ${recipient}.` };
		case 'scheduled':
			return { tone: 'info', text: `Transfer ${id} is scheduled: it moves no money until it is paid.` };
		case 'sending':
			return {
				tone: 'warning',
				text: `Transfer ${id} is still being sent: the ledger has not answered yet. Do not send it again.`,
			};
		case 'unconfirmed':
			return {
				tone: 'error',
				text:
					`No clear answer from the ledger for transfer ${id}: the money may have left, and nothing was refunded. ` +
					'Do not send it again. Check the ledger, then settle it with transfer_revert.',
			};
		case 'pending':
			return {
				tone: 'warning',
				text: `Transfer ${id} is pending: the ledger call did not go through, so the amount stays reserved.`,
			};
		case 'failed':
			return { tone: 'warning', text: `The ledger did not accept transfer ${id}; the fund was refunded.` };
		case 'cancelled':
			return { tone: 'warning', text: `Transfer ${id} was cancelled; the fund was refunded.` };
		default:
			return {
				tone: 'warning',
				text: `Transfer ${id} has the status "${status || 'none'}", which this page does not know. Check it before sending again.`,
			};
	}
}
