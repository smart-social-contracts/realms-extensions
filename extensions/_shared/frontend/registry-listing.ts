/**
 * A file registry's package listings, /api/extensions and /api/codices, read to the end. The registry answers a page at
 * a time, sorted by id: a page that is not the last carries X-Next-After, the percent-encoded id the next page starts
 * after (?after=), and the last carries none, nor does a registry that lists in one page. Reading only the first page
 * would let the packages that sort first hide the others.
 */

/** At most this many pages of one listing: a registry whose listing never ends cannot hold up the page that reads it. */
export const LISTING_PAGES_MAX = 200;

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
		if (next <= after) {
			throw new RegistryListingError(
				`${route}: the file registry's next page starts after ${JSON.stringify(next)}, which does not move past ` +
					`${JSON.stringify(after)}: its listing goes round, and reading stops`
			);
		}
		if (until !== undefined && next >= until) return items;
		after = next;
	}
	throw new RegistryListingError(
		`${route}: the file registry's listing runs past ${LISTING_PAGES_MAX} pages, so reading stops: what it lists after ` +
			`${JSON.stringify(after)} is not shown`
	);
}
