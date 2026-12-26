/** Portal join URL for registration letters. Built in the browser; never invent gos.earth. */

export type LetterJoinLocation = {
	origin: string;
	slug: string | null;
	via: 'portal' | 'fallback';
};

export type LetterJoinWindow = {
	location?: {
		origin?: string;
		href?: string;
		pathname?: string;
		search?: string;
		ancestorOrigins?: ArrayLike<string>;
	};
	document?: { referrer?: string };
};

const CANISTER_HOST = /(\.icp0\.io|\.ic0\.app|\.raw\.icp0\.io)$/i;

export function parseRealmSlugFromPath(pathname: string): string | null {
	const match = String(pathname || '').match(/^\/r\/([^/]+)/);
	if (!match?.[1]) return null;
	try {
		return decodeURIComponent(match[1]);
	} catch {
		return match[1];
	}
}

export function isRawCanisterHost(hostname: string): boolean {
	const host = String(hostname || '').toLowerCase();
	if (CANISTER_HOST.test(host)) return true;
	// A local network: <canister-id>.localhost
	if (host.endsWith('.localhost') && host !== 'localhost') return true;
	return false;
}

function originOf(raw: string): URL | null {
	const text = String(raw || '').trim();
	if (!text) return null;
	try {
		const url = new URL(text);
		if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
		return url;
	} catch {
		return null;
	}
}

export function configuredPortalUrl(
	globalObj: { __CANISTER_IDS?: { portal_url?: string } } = globalThis as {
		__CANISTER_IDS?: { portal_url?: string };
	},
): string {
	return String(globalObj.__CANISTER_IDS?.portal_url || '').trim();
}

/**
 * Where a registration letter's join link points: the realm's own portal page (``portal_url`` in the realm's
 * /canister_ids.js, ``https://<portal>/r/<slug>``), or else the page's own location: its origin, with the slug of its
 * own ``/r/<slug>`` path when it is served on a portal, else the realm's own /join. Never the referrer, the frames
 * around the page nor its query (``?slug=``): whoever links to the page or frames it chooses those, and a letter's
 * one-use code would go to their site.
 */
export function resolveLetterJoinLocation(
	input: {
		origin?: string;
		href?: string;
		pathname?: string;
		portalUrl?: string;
	},
): LetterJoinLocation {
	const portal = originOf(input.portalUrl || '');
	const portalSlug = portal ? parseRealmSlugFromPath(portal.pathname) : null;
	if (portal && portalSlug && !isRawCanisterHost(portal.hostname)) {
		return { origin: portal.origin, slug: portalSlug, via: 'portal' };
	}

	let origin = String(input.origin || '').replace(/\/+$/, '');
	let pathname = String(input.pathname || '');
	if (input.href) {
		const page = originOf(input.href);
		if (page) {
			origin = origin || page.origin;
			pathname = pathname || page.pathname;
		}
	}
	let pageHost = '';
	try {
		pageHost = origin ? new URL(origin).hostname : '';
	} catch {
		pageHost = '';
	}
	const pathSlug = parseRealmSlugFromPath(pathname);
	if (pathSlug && origin && !isRawCanisterHost(pageHost)) {
		return { origin, slug: pathSlug, via: 'portal' };
	}
	return { origin, slug: null, via: 'fallback' };
}

export function resolveLetterJoinLocationFromWindow(
	win: LetterJoinWindow = globalThis as LetterJoinWindow,
	portalUrl = configuredPortalUrl(),
): LetterJoinLocation {
	const loc = win.location || {};
	return resolveLetterJoinLocation({ origin: loc.origin, href: loc.href, pathname: loc.pathname, portalUrl });
}

export function buildLetterJoinUrl(code: string, loc: LetterJoinLocation): string {
	const origin = String(loc.origin || '').replace(/\/+$/, '');
	const q = `code=${encodeURIComponent(code)}`;
	if (loc.via === 'portal' && loc.slug) {
		return `${origin}/r/${encodeURIComponent(loc.slug)}/join?${q}`;
	}
	return origin ? `${origin}/join?${q}` : `/join?${q}`;
}

/** The address the letters' links and QR codes point to, as the page shows it before it generates them: the join
 *  link with ``…`` for each letter's own code. */
export function letterJoinPreview(
	win: LetterJoinWindow = globalThis as LetterJoinWindow,
	portalUrl = configuredPortalUrl(),
): string {
	return buildLetterJoinUrl('', resolveLetterJoinLocationFromWindow(win, portalUrl)) + '…';
}

export function letterJoinUrlFromWindow(
	code: string,
	win: LetterJoinWindow = globalThis as LetterJoinWindow,
	portalUrl = configuredPortalUrl(),
): string {
	return buildLetterJoinUrl(code, resolveLetterJoinLocationFromWindow(win, portalUrl));
}
