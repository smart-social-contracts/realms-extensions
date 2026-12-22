/**
 * Days the law names (a contract's term, a payment's due date, a fiscal period, a licence's expiry), as a realm replies
 * them. GGG 0.3.1 writes such a day as text, ``YYYY-MM-DD``, in the realm's time zone: an end or a deadline is the last
 * day it covers. A realm before it replies seconds, an instant that each screen has read its own way. Both are read here.
 */
import { offsetMinutes, resolveLocalTime } from './realm-time.ts';

/** A day as a realm replies it: ``YYYY-MM-DD`` (GGG 0.3.1), seconds (before it), or nothing (null, 0, ""). */
export type RealmDay = number | string | null | undefined;

const DAY_TEXT = /^(\d{4})-(\d{2})-(\d{2})$/;
const SECONDS = /^\d+$/;
const MINUTE_MS = 60_000;

/** Whether ``value`` is a real day written ``YYYY-MM-DD`` (not 30 February). */
export function isDayText(value: unknown): value is string {
	const match = typeof value === 'string' ? DAY_TEXT.exec(value) : null;
	if (!match) return false;
	const [year, month, day] = match.slice(1).map(Number);
	const at = new Date(Date.UTC(year, month - 1, day));
	return at.getUTCFullYear() === year && at.getUTCMonth() === month - 1 && at.getUTCDate() === day;
}

/** The seconds ``value`` holds when a realm replied it as seconds (a number, or its digits); null for a day or none. */
export function secondsOf(value: RealmDay): number | null {
	if (typeof value === 'number') return Number.isFinite(value) && value > 0 ? value : null;
	if (typeof value === 'string' && SECONDS.test(value)) return Number(value) || null;
	return null;
}

/** Whether a realm replied ``value`` as anything at all: a day, or seconds that are not 0. */
export function hasDay(value: RealmDay): boolean {
	return isDayText(value) || secondsOf(value) !== null;
}

/** ``YYYY-MM-DD``: the day ``epoch`` seconds fall on in ``zone``. */
export function dayAt(epoch: number, zone: string): string {
	return new Date(epoch * 1000 + offsetMinutes(epoch * 1000, zone) * MINUTE_MS).toISOString().slice(0, 10);
}

/** ``YYYY-MM-DD`` of a day a realm replied: a day as it is, seconds as the day they fall on in ``zone``; "" for none. */
export function dayOf(value: RealmDay, zone: string): string {
	if (isDayText(value)) return value;
	const seconds = secondsOf(value);
	return seconds === null ? '' : dayAt(seconds, zone);
}

/** The first second of ``day`` (``YYYY-MM-DD``) in ``zone``; a day whose midnight the clocks skip starts an hour later.
 *  null for what is no day. */
export function dayStart(day: string, zone: string): number | null {
	if (!isDayText(day)) return null;
	for (const hour of ['00', '01']) {
		const at = resolveLocalTime(`${day}T${hour}:00`, zone);
		if (at.kind === 'ok') return at.epoch;
		if (at.kind === 'twice') return at.first;
	}
	return null;
}

/** The day after ``day`` (``YYYY-MM-DD``). */
export function nextDay(day: string): string {
	const [year, month, date] = day.split('-').map(Number);
	return new Date(Date.UTC(year, month - 1, date + 1)).toISOString().slice(0, 10);
}

/** When a day a realm replied begins, in seconds: seconds as they are, a day as its first second in ``zone``. */
export function startOf(value: RealmDay, zone: string): number | null {
	return isDayText(value) ? dayStart(value, zone) : secondsOf(value);
}

/**
 * The first second after an end or a deadline a realm replied: a day (the last one it covers, GGG 0.3.1) as the start
 * of the next day in ``zone``, which is the second GGG keeps it as; seconds as they are.
 */
export function endOf(value: RealmDay, zone: string): number | null {
	return isDayText(value) ? dayStart(nextDay(value), zone) : secondsOf(value);
}
