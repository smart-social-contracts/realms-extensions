// The realm's cover, as the public page draws it behind its hero.

// Raster images a data URL may hold: no SVG, which is a document of its own.
const RASTER = /^data:image\/(?:png|jpeg|gif|webp|avif);base64,[A-Za-z0-9+/]+={0,2}$/;

/**
 * `value` when it is a cover the page draws: an https address, a path on the realm's own site (`/custom/...`), or a
 * raster image as a data URL. Anything else, an address with quotes or spaces among them, is no cover: ''.
 */
export function coverUrl(value: unknown): string {
	const v = typeof value === 'string' ? value.trim() : '';
	if (!v || /[\s"'()\\<>]/.test(v.replace(/^data:[^,]*,/, ''))) return '';
	if (v.startsWith('data:')) return RASTER.test(v) ? v : '';
	if (v.startsWith('/') && !v.startsWith('//')) return v;
	try {
		return new URL(v).protocol === 'https:' ? v : '';
	} catch {
		return '';
	}
}

/** The CSS value that draws `cover`, quoted as a CSS string: what goes into `background-image`. */
export function coverCss(cover: string): string {
	return `url(${JSON.stringify(cover)})`;
}
