import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import { explainQuestion } from './explain.ts';

describe("what a chapter says stays out of the member's question", () => {
	it('names no citation of the chapter in the question', () => {
		const question = explainQuestion({
			file: 'eu/data_protection.py',
			layer: 'eu',
			standing: 'runs',
			// What a caller from before passed: the chapter's own `legislation="…"` texts.
			legislation: ['GDPR Art. 5'],
		} as any);
		assert.equal(question, 'Explain eu/data_protection.py (layer eu, runs here): what it allows, what it forbids, and why.');
	});

	it('leaves the chapter text, citations and all, to the context the assistant reads as the chapter', () => {
		const source = readFileSync(new URL('./CodexViewer.svelte', import.meta.url), 'utf8');
		assert.doesNotMatch(source, /citedLegislation|legislation: /);
		assert.match(source, /context: \{\s*text,/);
	});
});

describe('explainQuestion', () => {
	it('asks about the whole chapter by its file and its layer', () => {
		assert.equal(
			explainQuestion({ file: 'eu/data_protection.py', layer: 'eu', standing: 'runs' }),
			'Explain eu/data_protection.py (layer eu, runs here): what it allows, what it forbids, and why.',
		);
	});

	it('asks about the lines selected', () => {
		assert.equal(
			explainQuestion({
				file: 'eu/es/tax.py',
				layer: 'eu/es',
				standing: 'runs',
				range: { startLine: 9, endLine: 31 },
			}),
			'Explain lines 9-31 of eu/es/tax.py (layer eu/es, runs here): ' +
				'what they allow, what they forbid, and why.',
		);
	});

	it('asks about one line as one line', () => {
		assert.match(
			explainQuestion({
				file: 'eu/es/tax.py',
				layer: 'eu/es',
				standing: 'runs',
				range: { startLine: 9, endLine: 9 },
			}),
			/^Explain line 9 of eu\/es\/tax\.py .*what it allows/,
		);
	});

	it('says a chapter is what the running one builds on — never that it is overridden', () => {
		const question = explainQuestion({
			file: 'eu/data_protection.py',
			layer: 'eu',
			standing: 'builds_on',
			runsFile: 'eu/es/data_protection.py',
		});

		assert.match(question, /layer eu, what eu\/es\/data_protection\.py builds on/);
		assert.doesNotMatch(question, /overrid/i);
	});

	it('says when the realm does not run the layer at all', () => {
		assert.match(
			explainQuestion({ file: 'eu/procedure.py', layer: 'eu', standing: 'not_run' }),
			/\(layer eu, a layer this realm does not run\)/,
		);
	});

	it('asks a calendar what dates it sets, not what it allows', () => {
		const question = explainQuestion({
			file: 'eu/es/calendar.json',
			layer: 'eu/es',
			standing: 'runs',
			language: 'json',
		});

		assert.match(question, /what dates it sets and what they are for/);
		assert.doesNotMatch(question, /forbids/);
	});

	it('says of a codex of the earlier kind that the realm no longer runs it', () => {
		// Not "an earlier codex": a reverted row is usually the newer version, and the realm does not run it either.
		const question = explainQuestion({ file: 'agora@1.1.0', layer: '', standing: 'no_longer_run' });

		assert.equal(
			question,
			'Explain agora@1.1.0 (a codex this realm no longer runs): what it allows, what it forbids, and why.',
		);
		assert.doesNotMatch(question, /runs here/);
		assert.doesNotMatch(question, /overrid/i);
	});

	it('says when the text is not there because it failed its check', () => {
		const question = explainQuestion({
			file: 'eu/tax.py',
			layer: 'eu',
			standing: 'not_run',
			unverified: true,
		});

		assert.match(question, /^Explain eu\/tax\.py \(layer eu, a layer this realm does not run\): /);
		assert.match(question, /did not match the digest its release pins, so it is not here\.$/);
	});

	it('leaves out a layer a codex of the earlier kind does not have', () => {
		assert.equal(
			explainQuestion({ file: 'tax_collection.py', layer: '', standing: 'runs' }),
			'Explain tax_collection.py (runs here): what it allows, what it forbids, and why.',
		);
	});
});
