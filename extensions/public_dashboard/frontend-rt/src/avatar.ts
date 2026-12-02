/**
 * The picture of a member who has none: a square of 5 by 5 cells, mirrored left to right, in one gray on an off-white
 * ground, drawn from their principal. It needs no network: an avatar service would learn from every page view whose
 * avatar is shown. The realm's shell draws the same one (realms-gos src/lib/utils/avatar.ts), so a member looks the
 * same on this page as in the top bar.
 */

const GRAYS = ['#262626', '#404040', '#525252', '#737373'];
const BACKGROUND = '#F5F5F4';
const SIDE = 5;

/** A 32-bit hash of ``text``: FNV-1a, then mixed so that every bit depends on every character. */
function hash(text: string): number {
	let h = 0x811c9dc5;
	for (let i = 0; i < text.length; i++) {
		h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
	}
	h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
	h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
	return (h ^ (h >>> 16)) >>> 0;
}

/** The pattern for ``seed``, the same everywhere, as an SVG data URL. */
export function fallbackAvatar(seed: string): string {
	const h = hash(seed || 'anonymous');
	const half = Math.ceil(SIDE / 2);
	const cells = h & ((1 << (SIDE * half)) - 1) || 0b010101010101010; // never a blank square
	const rects: string[] = [];
	for (let row = 0; row < SIDE; row++) {
		for (let col = 0; col < half; col++) {
			if (!(cells & (1 << (row * half + col)))) continue;
			for (const x of new Set([col, SIDE - 1 - col])) {
				rects.push(`<rect x="${x + 1}" y="${row + 1}" width="1" height="1"/>`);
			}
		}
	}
	const gray = GRAYS[h >>> 30];
	const svg =
		`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIDE + 2} ${SIDE + 2}" shape-rendering="crispEdges">` +
		`<rect width="${SIDE + 2}" height="${SIDE + 2}" fill="${BACKGROUND}"/><g fill="${gray}">${rects.join('')}</g></svg>`;
	return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
