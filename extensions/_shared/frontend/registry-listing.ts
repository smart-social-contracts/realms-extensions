/**
 * A file registry's package listings, /api/extensions and /api/codices, read to the end. The registry answers a page at
 * a time, sorted by id: a page that is not the last carries X-Next-After, the percent-encoded id the next page starts
 * after (?after=), and the last carries none, nor does a registry that lists in one page. Reading only the first page
 * would let the packages that sort first hide the others.
 */

/** At most this many pages of one listing: a registry whose listing never ends cannot hold up the page that reads it. */
export const LISTING_PAGES_MAX = 200;

/**
 * ``a`` against ``b`` by code point, negative, 0 or positive, as the registry (Python) sorts its ids. JavaScript's own
 * ``<`` compares UTF-16 units, and orders a character past U+FFFF (a surrogate pair) before one from U+E000 to U+FFFF.
 */
export function compareCodePoints(a: string, b: string): number {
	let i = 0;
	let j = 0;
	while (i < a.length && j < b.length) {
		const x = a.codePointAt(i)!;
		const y = b.codePointAt(j)!;
		if (x !== y) return x - y;
		i += x > 0xffff ? 2 : 1;
		j += y > 0xffff ? 2 : 1;
	}
	return (i < a.length ? 1 : 0) - (j < b.length ? 1 : 0); // the one with code points left sorts after
}

/** A listing that could not be read to its end: it ran past LISTING_PAGES_MAX pages, or went round. */
export class RegistryListingError extends Error {}

/**
 * Every entry of the listing ``route`` of the registry at ``base``. With ``until``, it stops once the pages have passed
 * that id: every entry up to it is read. An ``after`` that does not move past the one before, or more than
 * LISTING_PAGES_MAX pages, ends it with a RegistryListingError that says so; a page the registry does not serve with
 * an Error.
 */
export async function listAllPages<T>(base: string, route: string, until?: string, get: typeof fetch = fetch): Promise<T[]> {
	const items: T[] = [];
	let after = '';
	for (let pages = 0; pages < LISTING_PAGES_MAX; pages++) {
		const url = after ? `${base}${route}?after=${encodeURIComponent(after)}` : `${base}${route}`;
		const resp = await get(url, { headers: { Accept: 'application/json' } });
		if (!resp.ok) throw new Error(`HTTP ${resp.status} from ${url}: ${await resp.text().catch(() => '')}`);
		const page = await resp.json();
		if (!Array.isArray(page)) throw new Error(`${route}: the file registry's page is not a list`);
		items.push(...(page as T[]));
		const header = resp.headers.get('X-Next-After');
		if (header === null) return items;
		let next: string;
		try {
			next = decodeURIComponent(header);
		} catch {
			throw new RegistryListingError(`${route}: the file registry's next page is named ${JSON.stringify(header)}, no percent-encoded id`);
		}
		if (compareCodePoints(next, after) <= 0) {
			throw new RegistryListingError(
				`${route}: the file registry's next page starts after ${JSON.stringify(next)}, which does not move past ` +
					`${JSON.stringify(after)}: its listing goes round, and reading stops`
			);
		}
		if (until !== undefined && compareCodePoints(next, until) >= 0) return items;
		after = next;
	}
	throw new RegistryListingError(
		`${route}: the file registry's listing runs past ${LISTING_PAGES_MAX} pages, so reading stops: what it lists after ` +
			`${JSON.stringify(after)} is not shown`
	);
}
