import { before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as PDFLib from 'pdf-lib';
import { TOO_LONG, accentOf, contrastOnWhite, dataUrlImage, loadLogoBytes, renderLetterPdf } from './letterPdf.ts';
import { letterExpiry, unprintable } from './letterSettings.ts';
import { LETTER_LANGUAGES, letterText, type LetterLanguage } from './letterText.ts';

const issuedAt = new Date(2026, 11, 13, 12);

function render(name: string, address: string, language: LetterLanguage = 'en', realm = 'València'): Promise<Uint8Array> {
	const expiresAt = letterExpiry(15, issuedAt);
	const text = letterText(language, { realm, name, office: '', contact: 'registre@valencia.example', issuedAt, expiresAt, demo: true });
	const letter = {
		id: 'C-1', name, address, code: '7K2M-Q9XT-04HB-WZ5R', join_path: '', join_url: 'https://demo.gos.earth/r/valencia/join?code=7K2M-Q9XT-04HB-WZ5R',
		issued_at: issuedAt.getTime() / 1000, expires_at: expiresAt.getTime() / 1000, text,
	};
	return renderLetterPdf(letter, { realmName: realm }, 'pdf-lib.min.js');
}

async function pages(bytes: Uint8Array): Promise<number> {
	return (await PDFLib.PDFDocument.load(bytes)).getPageCount();
}

describe('the letter fits one A4 page', () => {
	before(() => {
		(globalThis as unknown as { PDFLib: unknown }).PDFLib = PDFLib; // the browser loads it from the extension's own files
	});

	for (const { id } of LETTER_LANGUAGES) {
		it(`in ${id}`, async () => {
			assert.equal(await pages(await render('Maria Sample', 'Carrer de Sueca 00, 2\n46006 València', id)), 1);
		});

		it(`in ${id} with a long name, address and realm`, async () => {
			const name = 'Maria dels Àngels Montserrat Gal·la Güell i Muñoz de la Peña-Françesc de Borja';
			const address = `Urbanització ${'Ciutat de les Arts '.repeat(4)}\nEdifici Nova Esperança, escala C, planta 12, porta 48\nBústia 112\n46013 València\nComunitat Valenciana\nEspanya`;
			assert.equal(await pages(await render(name, address, id, 'Mancomunitat de Municipis de l\'Horta Sud i la Ribera')), 1);
		});
	}

	it('breaks a word longer than the line', async () => {
		assert.equal(await pages(await render('X'.repeat(120), 'Y'.repeat(200))), 1);
	});

	it('is refused, not cut, when the address leaves no room', async () => {
		await assert.rejects(render('Maria Sample', 'One more line\n'.repeat(40)), { message: TOO_LONG });
	});
});

describe('the colour', () => {
	it('is the realm\'s, and a realm with none prints in black', () => {
		assert.deepEqual(accentOf('#990000'), [0.6, 0, 0]);
		for (const none of [undefined, '', 'red', '#12']) assert.equal(accentOf(none), null);
	});

	it('is darkened until it reads on white', () => {
		for (const light of ['#ffffff', '#ffd700', '#7fffd4', '#ff0000']) {
			assert.ok(contrastOnWhite(accentOf(light)!) >= 4.5, light);
		}
	});
});

describe('the logo', () => {
	it('of a realm that uploaded one is read from its data URL, without a fetch', async () => {
		const url = `data:image/png;base64,${btoa('\x89PNG')}`;
		const original = globalThis.fetch;
		globalThis.fetch = (() => Promise.reject(new Error('refused by the page\'s policy'))) as typeof fetch;
		try {
			assert.deepEqual(await loadLogoBytes(url), { mime: 'image/png', bytes: new Uint8Array([0x89, 0x50, 0x4e, 0x47]) });
		} finally {
			globalThis.fetch = original;
		}
		assert.equal(dataUrlImage('/custom/logo.png'), null);
	});
});

describe('what the font can print', () => {
	it('is what unprintable says: every letter of Latin-1 and WinAnsi, and no other', async () => {
		const font = await (await PDFLib.PDFDocument.create()).embedFont(PDFLib.StandardFonts.Helvetica);
		for (let code = 0x20; code < 0x2200; code++) {
			const ch = String.fromCharCode(code);
			if ((code > 0x7e && code < 0xa0) || ch !== ch.normalize('NFC') || 'ŀĿ'.includes(ch) || /\s/.test(ch)) continue;
			let prints = true;
			try {
				font.encodeText(ch);
			} catch {
				prints = false;
			}
			assert.equal(unprintable(ch) === '', prints, `U+${code.toString(16)} ${ch}`);
		}
	});
});
