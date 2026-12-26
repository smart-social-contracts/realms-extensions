import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
	emptyJob,
	etaSeconds,
	fingerprintJson,
	keptLetters,
	LETTER_BATCH,
	nextMintBatch,
	ownJob,
	parseCitizenRows,
	postalAddress,
	safeLetterFilename,
	stillWorks,
	storedJob,
} from './letterJob.ts';
import { DEFAULT_LETTER_SETTINGS } from './letterSettings.ts';

describe('postalAddress', () => {
	it('reads address, postal_address, or extra', () => {
		assert.equal(postalAddress({ address: '  1 Main St  ' }), '1 Main St');
		assert.equal(postalAddress({ postal_address: '2 Side Rd' }), '2 Side Rd');
		assert.equal(
			postalAddress({ extra: { address: { line1: '3 Ave', city: 'Town' } } }),
			'3 Ave\nTown',
		);
		assert.equal(postalAddress({ name: 'Ada' }), '');
	});
});

describe('parseCitizenRows', () => {
	it('requires id and postal address', () => {
		const { rows, errors } = parseCitizenRows([
			{ id: 'C-1', name: 'Ada', address: '1 Street' },
			{ name: 'No id', address: '2 Street' },
			{ id: 'C-3', name: 'No address' },
		]);
		assert.equal(rows.length, 1);
		assert.equal(rows[0]?.id, 'C-1');
		assert.equal(errors.length, 2);
	});

	it('refuses, before any code is made, a person whose name the letter cannot print', () => {
		const { rows, errors } = parseCitizenRows([
			{ id: 'C-1', name: 'Núria Puigcerdà i Gal·la', address: 'Carrer Muñoz, Alcàsser' },
			{ id: 'C-2', name: 'Lu\u0301cia', address: 'Plac\u0327a del Coŀlegi' },
			{ id: 'C-3', name: 'Łukasz Ștefan', address: '1 Street' },
			{ id: 'C-4', name: 'Anna', address: 'ул. Мира 1' },
		]);
		assert.deepEqual(rows.map((r) => [r.name, r.address]), [
			['Núria Puigcerdà i Gal·la', 'Carrer Muñoz, Alcàsser'],
			['Lúcia', 'Plaça del Col·legi'],
		]);
		assert.deepEqual(errors.map((e) => e.id), ['C-3', 'C-4']);
		assert.match(errors[0]!.error, /cannot print “ŁȘ”/);
	});
});

describe('stillWorks', () => {
	it('is false for no letter, one whose code lapsed, and one made before letters had a date', () => {
		const letter = { id: 'C-1', name: '', address: '', code: 'X', join_path: '', issued_at: 100, expires_at: 200 };
		assert.equal(stillWorks(letter, 199_000), true);
		assert.equal(stillWorks(letter, 200_000), false);
		assert.equal(stillWorks(undefined, 0), false);
		assert.equal(stillWorks({ ...letter, expires_at: undefined as unknown as number }, 0), false);
	});
});

describe('keptLetters', () => {
	const rows = ['A', 'B', 'C'].map((id) => ({ id, name: `New ${id}`, address: `${id} New Road`, raw: {} }));
	const minted = (id: string, expires_at: number) =>
		({ id, name: 'Old', address: 'Old Road', code: `CODE-${id}`, join_path: '', issued_at: 1, expires_at });
	const later = Math.floor(Date.now() / 1000) + 3600;

	it('a batch started again keeps the codes that still work, which may be in the post', () => {
		const before = emptyJob(rows, 'abc', DEFAULT_LETTER_SETTINGS);
		before.minted = { A: minted('A', later), B: minted('B', 2), Z: minted('Z', later) };
		const kept = keptLetters(rows, before);
		assert.deepEqual(Object.keys(kept), ['A']);
		assert.deepEqual([kept.A!.code, kept.A!.name, kept.A!.address], ['CODE-A', 'New A', 'A New Road']);
		assert.deepEqual(keptLetters(rows, null), {});
	});
});

describe('nextMintBatch / resume cursor', () => {
	const rows = ['A', 'B', 'C', 'D', 'E'].map((id) => ({
		id,
		name: id,
		address: `${id} Road`,
		raw: { id, address: `${id} Road` },
	}));

	it('chunks and skips already-minted ids so resume does not remint', () => {
		const minted = new Set(['A', 'B']);
		const first = nextMintBatch(rows, minted, 0, 2);
		assert.deepEqual(first.map((r) => r.id), ['C', 'D']);
		for (const row of first) minted.add(row.id);
		const second = nextMintBatch(rows, minted, 0, 2);
		assert.deepEqual(second.map((r) => r.id), ['E']);
		assert.ok(!second.some((r) => r.id === 'A' || r.id === 'B'));
	});

	it('respects LETTER_BATCH', () => {
		const many = Array.from({ length: LETTER_BATCH + 3 }, (_, i) => ({
			id: `C-${i}`,
			name: `N${i}`,
			address: `${i} St`,
			raw: { id: `C-${i}` },
		}));
		assert.equal(nextMintBatch(many, [], 0).length, LETTER_BATCH);
	});
});

describe('job helpers', () => {
	it('fingerprints JSON stably and names files per letter', () => {
		assert.equal(fingerprintJson('[1]'), fingerprintJson('[1]'));
		assert.notEqual(fingerprintJson('[1]'), fingerprintJson('[2]'));
		assert.equal(safeLetterFilename({ id: 'C-1', name: 'Ada Lovelace' }), 'letter-C-1-Ada_Lovelace.pdf');
	});

	it('tracks a pause cursor on the job', () => {
		const parsed = parseCitizenRows([
			{ id: 'C-1', address: '1 St' },
			{ id: 'C-2', address: '2 St' },
		]);
		const job = emptyJob(parsed.rows, 'abc', DEFAULT_LETTER_SETTINGS);
		job.cursor = 1;
		job.minted['C-1'] = {
			id: 'C-1',
			name: '',
			address: '1 St',
			code: 'already',
			join_path: '/join',
			issued_at: 1_797_000_000,
			expires_at: 1_798_000_000,
		};
		assert.equal(job.cursor, 1);
		const need = nextMintBatch(job.rows, Object.keys(job.minted), job.cursor);
		assert.deepEqual(need.map((r) => r.id), ['C-2']);
	});

	it('estimates remaining time after progress', () => {
		const eta = etaSeconds(10, 100, Date.now() - 10_000, Date.now());
		assert.ok(eta != null && eta >= 80 && eta <= 100);
	});
});

describe('what this browser keeps of a letter job', () => {
	const rows = [
		{ id: 'C-1', name: 'Ada', address: '1 Street', raw: { quarter: 'North' } },
		{ id: 'C-2', name: 'Bo', address: '2 Street', raw: {} },
	];
	const letter = (id: string, code: string) => ({ id, name: id, address: 'a', code, invite: `I-${id}`, join_path: '', join_url: `https://x/join?code=${code}`, issued_at: 1, expires_at: 4_000_000_000 });
	const job = () => ({ ...emptyJob(rows, 'abc', DEFAULT_LETTER_SETTINGS, 'alice'), minted: { 'C-1': letter('C-1', 'ONE'), 'C-2': letter('C-2', 'TWO') }, downloaded: ['C-1'], cursor: 1 });

	it('belongs to whoever started it: no one else, signed out included, reads it', () => {
		assert.equal(ownJob(job(), 'alice')?.owner, 'alice');
		assert.equal(ownJob(job(), 'bob'), null);
		assert.equal(ownJob(job(), ''), null);
		assert.equal(ownJob({ ...job(), owner: undefined }, 'alice'), null); // saved before a job named who started it
	});

	it('is not kept once every code of an unfinished job has expired', () => {
		const later = 4_000_000_001 * 1000;
		assert.equal(ownJob(job(), 'alice', later), null);
		assert.equal(ownJob({ ...job(), doneAt: 5 }, 'alice', later)?.owner, 'alice'); // a finished one keeps its census
		const one = { ...job(), minted: { ...job().minted, 'C-2': { ...job().minted['C-2'], expires_at: 5_000_000_000 } } };
		assert.equal(ownJob(one, 'alice', later)?.owner, 'alice'); // one code still works
	});

	it("keeps no code of a letter whose PDF was downloaded, and that letter no longer prints", () => {
		const kept = storedJob(job());
		assert.equal(kept.minted['C-1'].code, '');
		assert.equal(kept.minted['C-1'].join_url, undefined);
		assert.equal(kept.minted['C-1'].invite, 'I-C-1');
		assert.equal(kept.minted['C-2'].code, 'TWO');
		assert.equal(stillWorks(kept.minted['C-1']), false);
		assert.equal(stillWorks(kept.minted['C-2']), true);
	});

	it('keeps of a finished job only the ids and invites, for the census of who joined', () => {
		const kept = storedJob({ ...job(), downloaded: ['C-1', 'C-2'], cursor: 2, doneAt: 5 });
		assert.ok(!JSON.stringify(kept).includes('Ada') && !JSON.stringify(kept).includes('1 Street'));
		assert.ok(!JSON.stringify(kept).includes('ONE') && !JSON.stringify(kept).includes('TWO'));
		assert.deepEqual(Object.values(kept.minted).map((l) => l.invite), ['I-C-1', 'I-C-2']);
		assert.deepEqual(kept.rows.map((r) => r.id), ['C-1', 'C-2']);
	});
});
