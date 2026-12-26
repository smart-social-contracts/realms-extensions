// Asking the member before an act: the host's dialog, or the browser's own where the host has none. An act is never
// taken as confirmed by default; when no dialog could be shown, the page says so and does nothing.

export type Confirmation = { title: string; body: string; confirmLabel?: string; danger?: boolean };

/** What came of asking: the member confirmed, declined, or no dialog could be shown. */
export type Answer = 'confirmed' | 'declined' | 'unavailable';

/** What a page says when no dialog could be shown. */
export const NOT_SHOWN = 'The confirmation could not be shown, so nothing was done.';

type BrowserConfirm = (text: string) => boolean;

/**
 * Ask through `ctx.openModal`, with Cancel and the confirming action; where the host has no dialog, through the
 * browser's `confirm` (`browser`). A dialog that cannot open, or answers in no way it knows, is `unavailable`.
 */
export async function askToConfirm(
	ctx: any,
	opts: Confirmation,
	browser: BrowserConfirm | undefined = typeof globalThis.confirm === 'function' ? globalThis.confirm.bind(globalThis) : undefined,
): Promise<Answer> {
	if (typeof ctx?.openModal === 'function') {
		try {
			const { actionId } = await ctx.openModal({
				title: opts.title,
				body: opts.body,
				actions: [
					{ id: 'cancel', label: 'Cancel', tone: 'secondary' },
					{ id: 'confirm', label: opts.confirmLabel || 'Confirm', tone: opts.danger ? 'danger' : 'primary' },
				],
			});
			return actionId === 'confirm' ? 'confirmed' : 'declined';
		} catch {
			return 'unavailable';
		}
	}
	if (typeof browser !== 'function') return 'unavailable';
	try {
		return browser(`${opts.title}\n\n${opts.body}`) ? 'confirmed' : 'declined';
	} catch {
		return 'unavailable';
	}
}
