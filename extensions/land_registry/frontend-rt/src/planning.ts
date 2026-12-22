/**
 * What the registry shows of planning (GGG domain `planning`, I-AST-6, I-LIC-4): the zones a parcel lies in, which the
 * realm sets with `land_zone_set`, and the licences that name a parcel (`License.land`). GGG keeps no plan or boundary,
 * only which parcels lie in which zone, so a planning zone has no shape to draw on the map.
 */

import { isDayText, secondsOf, type RealmDay } from '../../../_shared/frontend/realm-day.ts';
import { formatInZone } from '../../../_shared/frontend/realm-time.ts';

/** The most zones a parcel lies in (realms-gos `api/assets.py` ZONES_MAX, ggg I-AST-6). */
export const MAX_ZONES = 8;

export type Zone = { id: string; name: string; kind: string };
/** ``expires_at``: seconds from a realm before GGG 0.3.1, the last day it holds (YYYY-MM-DD) from it on, 0 for none. */
export type Licence = { id: string; kind: string; holder: string; status: string; expires_at: RealmDay; land: string };

/** Whether an id is that of a member's home cell, an h3 index: 15 hex digits, the first an 8. */
export function isHomeCell(id: string): boolean {
	return /^8[0-9a-f]{14}$/i.test(id);
}

/**
 * Whether a zone `land_map` lists is one the realm defines (`zone_define`) rather than a member's home cell: the realm says so
 * with `defined`. A realm whose `land_map` does not say yet (it lists both kinds with the same fields and no flag, and no
 * other read lists the defined zones alone) is read from what is known: a zone some parcel lies in is defined (`land_zone_set`
 * takes no other), and any other is a home cell when its id is an h3 index (``isValidCell`` of h3-js when it is loaded, else the
 * shape of the id).
 */
export function isDefinedZone(
	row: unknown,
	named: ReadonlySet<string> = new Set(),
	isValidCell: (id: string) => boolean = isHomeCell,
): boolean {
	const { id, defined } = (row ?? {}) as { id?: unknown; defined?: unknown };
	if (typeof defined === 'boolean') return defined;
	const zone = String(id ?? '');
	return named.has(zone) || !isValidCell(zone);
}

/** The zones the realm defines among the zones `land_map` lists, by name (``named``: the zones the parcels lie in). */
export function planningZones(rows: unknown[], named: ReadonlySet<string> = new Set(), isValidCell?: (id: string) => boolean): Zone[] {
	return rows
		.filter((row: any) => row?.id && isDefinedZone(row, named, isValidCell))
		.map((row: any) => ({ id: String(row.id), name: String(row.name ?? ''), kind: String(row.kind ?? '') }))
		.sort((a, b) => (a.name || a.id).localeCompare(b.name || b.id));
}

/** The zones a parcel lies in as the realm sends them (`lies_in`); none for a row that has no list of text. */
export function zonesOf(raw: unknown): string[] {
	return Array.isArray(raw) ? raw.filter((zone): zone is string => typeof zone === 'string') : [];
}

/** A zone's name, or its id when the realm lists no such zone. */
export function zoneName(zones: Zone[], id: string): string {
	return zones.find((zone) => zone.id === id)?.name || id;
}

/** ``chosen`` with ``zone`` taken out if it is in, put in if it is not and the parcel has room. */
export function toggleZone(chosen: string[], zone: string, max = MAX_ZONES): string[] {
	if (chosen.includes(zone)) return chosen.filter((id) => id !== zone);
	return chosen.length < max ? [...chosen, zone] : chosen;
}

/** Whether two lists name the same zones, whatever the order. */
export function sameZones(a: string[], b: string[]): boolean {
	return a.length === b.length && a.every((zone) => b.includes(zone));
}

/** The filter's value for the parcels in no zone: a control character, which no zone a person defines starts with. */
export const NO_ZONE = '\u0001no-zone';

/** The parcels ``lands`` that lie in ``zone``, in none of them for `NO_ZONE`, or all of them for no zone. */
export function inZone<T extends { zones: string[] }>(lands: T[], zone: string): T[] {
	if (!zone) return lands;
	return zone === NO_ZONE ? lands.filter((land) => !land.zones.length) : lands.filter((land) => land.zones.includes(zone));
}

/** The licences that name a parcel, by parcel, from the rows of `license_list` (each says its `land`, or has none). */
export function licencesByParcel(rows: unknown[]): Map<string, Licence[]> {
	const byParcel = new Map<string, Licence[]>();
	for (const row of rows as any[]) {
		const land = String(row?.land ?? '');
		if (!land || !row?.id) continue;
		const licence: Licence = {
			id: String(row.id),
			kind: String(row.kind ?? ''),
			holder: String(row.holder ?? ''),
			status: String(row.status ?? ''),
			// A day (GGG 0.3.1) is kept as it is: Number() of "2027-06-30" would drop the expiry.
			expires_at: isDayText(row?.expires_at) ? row.expires_at : (secondsOf(row?.expires_at) ?? 0),
			land,
		};
		byParcel.set(land, [...(byParcel.get(land) ?? []), licence]);
	}
	return byParcel;
}

/** When a licence expires, as the registry says it: the last day it holds (GGG 0.3.1), or the time in the realm's
 *  zone that a realm before it replied; the empty text for one that does not expire. */
export function licenceExpiry(expires: RealmDay, zone: string): string {
	if (isDayText(expires)) return expires;
	const seconds = secondsOf(expires);
	return seconds === null ? '' : formatInZone(seconds, zone);
}
