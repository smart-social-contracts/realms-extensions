import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
	buildLetterJoinUrl,
	isRawCanisterHost,
	letterJoinPreview,
	letterJoinUrlFromWindow,
	parseRealmSlugFromPath,
	resolveLetterJoinLocation,
} from './letterJoinUrl.ts';
import { encodeJoinQr } from './letterQr.ts';
import { prepareLetterForPdf } from './letterPdf.ts';
import type { LetterText } from './letterText.ts';

const dated = { issued_at: 1_797_000_000, expires_at: 1_798_000_000, text: {} as LetterText };

describe('parseRealmSlugFromPath / canister host', () => {
	it('reads /r/<slug> and ignores canister hosts', () => {
		assert.equal(parseRealmSlugFromPath('/r/acme-demo/extensions/import_export'), 'acme-demo');
		assert.equal(parseRealmSlugFromPath('/extensions/import_export'), null);
		assert.equal(isRawCanisterHost('abcd-cai.icp0.io'), true);
		assert.equal(isRawCanisterHost('staging.gos.earth'), false);
		assert.equal(isRawCanisterHost('test.gos.earth'), false);
	});
});

describe('letter join URL', () => {
	it('prints portal host+slug /join?code= from the page the realm is served on', () => {
		const staging = resolveLetterJoinLocation({
			origin: 'https://staging.gos.earth',
			pathname: '/r/acme-demo/extensions/import_export',
		});
		assert.equal(staging.via, 'portal');
		assert.equal(
			buildLetterJoinUrl('ONE-USE-1', staging),
			'https://staging.gos.earth/r/acme-demo/join?code=ONE-USE-1',
		);

		const testHost = resolveLetterJoinLocation({
			origin: 'https://test.gos.earth',
			pathname: '/r/acme-demo/join',
		});
		assert.equal(
			buildLetterJoinUrl('ONE-USE-1', testHost),
			'https://test.gos.earth/r/acme-demo/join?code=ONE-USE-1',
		);

		const custom = resolveLetterJoinLocation({
			origin: 'https://portal.example.org',
			pathname: '/r/acme-demo/extensions/import_export',
		});
		assert.equal(
			buildLetterJoinUrl('ONE-USE-1', custom),
			'https://portal.example.org/r/acme-demo/join?code=ONE-USE-1',
		);
	});

	it("uses the realm's portal_url when the letter UI is the canister iframe", () => {
		const loc = resolveLetterJoinLocation({
			origin: 'https://frontend-cai.icp0.io',
			pathname: '/extensions/import_export',
			portalUrl: 'https://staging.gos.earth/r/acme-demo',
		});
		assert.equal(loc.via, 'portal');
		assert.equal(loc.slug, 'acme-demo');
		assert.equal(
			buildLetterJoinUrl('ABC', loc),
			'https://staging.gos.earth/r/acme-demo/join?code=ABC',
		);
	});

	it('does not invent gos.earth on a CLI-only canister (no portal host/slug)', () => {
		const loc = resolveLetterJoinLocation({
			origin: 'https://frontend-cai.icp0.io',
			pathname: '/extensions/import_export',
			search: '',
			portalUrl: 'https://staging.gos.earth',
		});
		assert.equal(loc.via, 'fallback');
		assert.equal(loc.slug, null);
		const url = buildLetterJoinUrl('CLI-1', loc);
		assert.equal(url, 'https://frontend-cai.icp0.io/join?code=CLI-1');
		assert.ok(!url.includes('gos.earth'));
		assert.ok(!url.includes('/r/'));
	});

	it('ignores a portal_url that names no realm', () => {
		const loc = resolveLetterJoinLocation({
			origin: 'https://frontend-cai.icp0.io',
			pathname: '/extensions/import_export',
			search: '',
			portalUrl: 'https://staging.gos.earth',
		});
		assert.equal(buildLetterJoinUrl('X', loc), 'https://frontend-cai.icp0.io/join?code=X');
	});

	it("uses a portal_url only with the realm's own /r/<slug>, never a slug the query names", () => {
		const loc = resolveLetterJoinLocation({
			origin: 'https://frontend-cai.icp0.io',
			pathname: '/extensions/import_export',
			portalUrl: 'https://test.gos.earth',
		});
		assert.equal(buildLetterJoinUrl('Z', loc), 'https://frontend-cai.icp0.io/join?code=Z');
		assert.equal(
			buildLetterJoinUrl('Z', resolveLetterJoinLocation({ origin: 'https://frontend-cai.icp0.io', portalUrl: 'https://test.gos.earth/r/acme-demo/' })),
			'https://test.gos.earth/r/acme-demo/join?code=Z',
		);
	});

	it('never takes the origin or the slug from the referrer, the frames around the page or its query', () => {
		const evil = {
			location: {
				origin: 'https://frontend-cai.icp0.io',
				pathname: '/extensions/import_export',
				search: '?portal=1&slug=x',
				ancestorOrigins: ['https://evil.example'],
			},
			document: { referrer: 'https://evil.example/r/x/extensions/import_export' },
		};
		assert.equal(letterJoinUrlFromWindow('C-9', evil, ''), 'https://frontend-cai.icp0.io/join?code=C-9');
		assert.equal(
			letterJoinUrlFromWindow('C-9', evil, 'https://staging.gos.earth/r/acme-demo'),
			'https://staging.gos.earth/r/acme-demo/join?code=C-9',
		);
	});

	it('shows the address the letters point to before it generates them', () => {
		const win = { location: { origin: 'https://frontend-cai.icp0.io', pathname: '/extensions/import_export' } };
		assert.equal(letterJoinPreview(win, 'https://staging.gos.earth/r/acme-demo'), 'https://staging.gos.earth/r/acme-demo/join?code=…');
		assert.equal(letterJoinPreview(win, ''), 'https://frontend-cai.icp0.io/join?code=…');
	});

	it('overrides a raw canister join_path from the host mint', () => {
		const joinUrl = letterJoinUrlFromWindow(
			'HOST-1',
			{ location: { origin: 'https://frontend-cai.icp0.io', pathname: '/extensions/import_export' } },
			'https://staging.gos.earth/r/acme-demo',
		);
		assert.equal(joinUrl, 'https://staging.gos.earth/r/acme-demo/join?code=HOST-1');
		const printed = prepareLetterForPdf({
			id: 'C-1',
			name: 'Ada',
			address: '1 Street',
			code: 'HOST-1',
			join_path: 'https://frontend-cai.icp0.io/join',
			join_url: joinUrl,
			...dated,
		});
		assert.equal(printed.join_url, 'https://staging.gos.earth/r/acme-demo/join?code=HOST-1');
	});
});

describe('local QR', () => {
	it('encodes the same portal URL without calling the network', () => {
		const url = 'https://staging.gos.earth/r/acme-demo/join?code=ONE-USE-1';
		const calls: unknown[][] = [];
		const original = globalThis.fetch;
		globalThis.fetch = ((...args: unknown[]) => {
			calls.push(args);
			throw new Error('QR must not fetch');
		}) as typeof fetch;
		try {
			const qr = encodeJoinQr(url);
			assert.ok(qr.size >= 21);
			assert.equal(qr.modules.length, qr.size);
			assert.equal(qr.modules[0]?.length, qr.size);
			assert.equal(qr.modules[0]?.[0], true);
			assert.equal(calls.length, 0);

			const prepared = prepareLetterForPdf({
				id: 'C-1',
				name: 'Ada',
				address: '1 Street',
				code: 'ONE-USE-1',
				join_path: 'https://frontend-cai.icp0.io/join',
				join_url: url,
				...dated,
			});
			assert.equal(prepared.join_url, url);
			assert.equal(prepared.qr.size, qr.size);
			assert.equal(calls.length, 0);
		} finally {
			globalThis.fetch = original;
		}
	});
});
