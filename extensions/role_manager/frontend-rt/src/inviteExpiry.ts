/** How long an invitation lasts. The realm reads an ``expires_in`` of 0 as never, so the page sends only a whole number of
 *  hours from 1 on, and refuses what is not one rather than making a link that never lapses. */

/** ``text``, the hours typed, as ``expires_in`` in seconds; null for an empty field, 0, a negative number, a fraction or
 *  anything that is no number. */
export function expiresIn(text: string | number | null | undefined): number | null {
	const value = typeof text === 'number' ? text : Number(String(text ?? '').trim() || NaN);
	return Number.isInteger(value) && value >= 1 ? value * 3600 : null;
}

export const EXPIRY_HINT = 'Enter how many hours the invitation lasts, a whole number from 1: an invitation made here always expires';
