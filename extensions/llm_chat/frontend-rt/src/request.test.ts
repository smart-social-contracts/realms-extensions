import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { codexIdOf, explainPrefill, pageFields, proposalIdOf } from './request.ts';

describe('explainPrefill', () => {
	it("fills in a question about a codex, named as the realm's codex_status names it", () => {
		assert.deepEqual(explainPrefill('codex:agora', { id: 'agora', version: '2.0.0' }), {
			message: 'Please explain this codex: [agora 2.0.0](/extensions/codex_viewer/agora)',
			codexId: 'agora',
		});
		assert.equal(explainPrefill('codex:other', { id: 'agora' })?.message, 'Please explain this codex: [codex_other](/extensions/codex_viewer/other)');
	});

	it('takes the id of `codex:<id>` only when it is a codex id', () => {
		assert.equal(explainPrefill('codex:agora-2.0_x', null)?.codexId, 'agora-2.0_x');
		for (const bad of ['codex:', 'codex:a b', 'codex:a](https://x.example)', 'codex:a:b', 'codex:' + 'a'.repeat(65), 'codex:é']) {
			assert.equal(explainPrefill(bad, null), null, bad);
		}
	});

	it("puts none of the link's own text in the question", () => {
		const prefill = explainPrefill('financial_statements');
		assert.match(prefill?.message ?? '', /financial statements/);
		assert.equal(prefill?.codexId, null);
		assert.equal(explainPrefill(null), null);
		assert.equal(explainPrefill('something_else'), null);
	});
});

describe('pageFields', () => {
	const proposal = { uri: 'realms://voting/proposal/P-4', label: 'Pay the builders' };

	it('sends nothing of the page while the member does not share it', () => {
		assert.deepEqual(pageFields(false, proposal, '/extensions/voting', null), {});
		assert.deepEqual(pageFields(false, { uri: 'realms://codex_viewer/codex/agora' }, '/x', null), {});
	});

	it('sends the page the member shares', () => {
		assert.deepEqual(pageFields(true, proposal, '/extensions/voting', null), {
			explain_proposal_id: 'P-4',
			page_context: { pathname: '/extensions/voting', extensionId: 'voting', title: 'Pay the builders', proposalId: 'P-4' },
			focus: { uri: proposal.uri, label: proposal.label },
		});
		assert.equal(pageFields(true, { uri: 'realms://codex_viewer/codex/agora' }, '/x', null).explain_codex_id, 'agora');
	});

	it("keeps a codex the member asked about in their own question, sharing or not", () => {
		assert.deepEqual(pageFields(false, proposal, '/x', 'agora'), { explain_codex_id: 'agora' });
	});
});

describe('the focus ids', () => {
	it('reads a codex and a proposal from their focus', () => {
		assert.equal(codexIdOf('realms://codex_viewer/codex/a%20b'), 'a b');
		assert.equal(proposalIdOf('realms://voting/proposal/P-%'), 'P-%');
		assert.equal(codexIdOf(undefined), null);
	});
});

describe('the page', () => {
	const source = readFileSync(new URL('./LlmChat.svelte', import.meta.url), 'utf8');
	const explain = source.slice(source.indexOf('function handleExplainParam'), source.indexOf('function handleExplainParam') + 1500);

	it("sends no question from a link without the member's click", () => {
		assert.doesNotMatch(explain, /sendMessage\(/);
		assert.doesNotMatch(source, /params\.get\('context'\)/);
	});

	it('reads the share switch for every page field it sends', () => {
		assert.match(source, /pageFields\(\s*prefSharePageContext,/);
		assert.doesNotMatch(source, /payload\.focus\s*=|payload\.page_context\s*=/);
	});
});
