import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { dayAt, dayOf, dayStart, endOf, hasDay, isDayText, nextDay, secondsOf, startOf } from './realm-day.ts';

const MADRID = 'Europe/Madrid';
const seconds = (iso: string) => Date.parse(iso) / 1000;

describe('a day as a realm replies it', () => {
	it('knows a real day written YYYY-MM-DD', () => {
		assert.equal(isDayText('2026-12-31'), true);
		assert.equal(isDayText('2028-02-29'), true);
		for (const bad of ['2026-02-30', '2026-13-01', '2026-1-1', '20261231', '', null, 1767225600]) assert.equal(isDayText(bad), false, String(bad));
	});

	it('reads seconds as a number or as digits, and 0 as none', () => {
		assert.equal(secondsOf(1767225600), 1767225600);
		assert.equal(secondsOf('1767225600'), 1767225600);
		for (const none of [0, '0', null, undefined, '', '2026-12-31', NaN]) assert.equal(secondsOf(none as any), null, String(none));
		assert.equal(hasDay('2026-12-31'), true);
		assert.equal(hasDay(1767225600), true);
		assert.equal(hasDay(0), false);
		assert.equal(hasDay(null), false);
	});

	it('dayOf: a day as it is (GGG 0.3.1), seconds as the day they fall on in the zone (before it)', () => {
		assert.equal(dayOf('2026-12-31', MADRID), '2026-12-31');
		assert.equal(dayOf('2026-12-31', 'Pacific/Kiritimati'), '2026-12-31'); // a day is the realm's: no zone moves it
		assert.equal(dayOf(seconds('2026-12-31T23:30:00Z'), MADRID), '2027-01-01');
		assert.equal(dayOf(seconds('2026-12-31T23:30:00Z'), 'UTC'), '2026-12-31');
		assert.equal(dayOf(String(seconds('2026-12-31T23:30:00Z')), MADRID), '2027-01-01');
		assert.equal(dayOf(0, MADRID), '');
		assert.equal(dayOf(null, MADRID), '');
		assert.equal(dayOf('', MADRID), '');
		assert.equal(dayAt(seconds('2026-01-01T00:00:00+01:00'), MADRID), '2026-01-01');
	});

	it('dayStart: the first second of a day in the zone, an hour later where the clocks skip midnight', () => {
		assert.equal(dayStart('2026-01-01', MADRID), seconds('2026-01-01T00:00:00+01:00'));
		assert.equal(dayStart('2026-03-29', MADRID), seconds('2026-03-29T00:00:00+01:00'));
		assert.equal(dayStart('2026-03-08', 'America/Havana'), seconds('2026-03-08T01:00:00-04:00'));
		assert.equal(dayStart('2026-02-30', MADRID), null);
		assert.equal(nextDay('2026-12-31'), '2027-01-01');
		assert.equal(nextDay('2028-02-28'), '2028-02-29');
	});

	it('startOf and endOf: a day as GGG 0.3.1 keeps it, seconds as they are', () => {
		assert.equal(startOf('2026-12-31', MADRID), seconds('2026-12-31T00:00:00+01:00'));
		assert.equal(endOf('2026-12-31', MADRID), seconds('2027-01-01T00:00:00+01:00')); // the last day it covers
		assert.equal(startOf(1767225600, MADRID), 1767225600);
		assert.equal(endOf(1767225600, MADRID), 1767225600);
		assert.equal(startOf(null, MADRID), null);
		assert.equal(endOf(0, MADRID), null);
	});
});
