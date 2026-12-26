import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import qrcode from 'qrcode-generator';
import { qrDataUrl, qrModules, qrSvg } from './qr.ts';
import * as request from './request.ts';

const LINK = 'ipp://request?c=aaaaa-aa&r=42';

describe('the QR code of a passport request', () => {
	it('is drawn in the page, as a data URL, and reads from no other site', () => {
		const src = qrDataUrl(LINK);
		assert.ok(src.startsWith('data:image/svg+xml;charset=utf-8,'));
		assert.equal(decodeURIComponent(src.slice(src.indexOf(',') + 1)), qrSvg(LINK));
		assert.equal('qrImageUrl' in request, false);
	});

	it('encodes the link, module for module', () => {
		const qr = qrcode(0, 'M');
		qr.addData(LINK);
		qr.make();
		const modules = qrModules(LINK);
		assert.equal(modules.length, qr.getModuleCount());
		modules.forEach((line, row) => line.forEach((dark, col) => assert.equal(dark, qr.isDark(row, col))));
		assert.notDeepEqual(qrModules(LINK.replace('42', '43')), modules);
	});

	it('has one square for each dark module, inside a quiet zone', () => {
		const dark = qrModules(LINK).flat().filter(Boolean).length;
		assert.equal((qrSvg(LINK).match(/<rect x=/g) ?? []).length, dark);
		assert.match(qrSvg(LINK, 4), new RegExp(`viewBox="0 0 ${qrModules(LINK).length + 8} `));
	});
});
