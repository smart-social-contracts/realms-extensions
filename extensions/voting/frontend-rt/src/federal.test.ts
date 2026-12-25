import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { federalVote, pathPart, voteNumber } from './federal.ts';

describe('federalVote', () => {
	it("takes the vote's ballot from `proposal`, the realm's own leg", () => {
		const vote = federalVote({ id: 'FV-3', status: 'open', proposal: 'P-9', action: { op: 'governance_update', title: 'T', args: { a: 1 } } });
		assert.deepEqual(vote?.local_leg, { proposal_id: 'P-9', status: '' });
		assert.deepEqual(vote?.action, { op: 'governance_update', args: { a: 1 } });
		assert.equal(vote?.title, 'T');
	});

	it('names no ballot for a vote the realm holds none for, or a reply from before `proposal`', () => {
		assert.equal(federalVote({ id: 'FV-3', status: 'open', proposal: '' })?.local_leg.proposal_id, '');
		assert.equal(federalVote({ id: 'FV-3', status: 'open' })?.local_leg.proposal_id, '');
		assert.equal(federalVote({ id: 'FV-3', proposal: 42 })?.local_leg.proposal_id, '');
	});

	it('shows a vote with no status as open, and drops a row with no id', () => {
		assert.equal(federalVote({ id: 'FV-1' })?.status, 'open');
		assert.equal(federalVote({ title: 'FV-1: x' }), null);
		assert.equal(federalVote(null), null);
	});
});

describe('voteNumber', () => {
	it('orders FV-n by n, other ids last', () => {
		assert.deepEqual(['FV-2', 'x', 'FV-10'].sort((a, b) => voteNumber(b) - voteNumber(a)), ['FV-10', 'FV-2', 'x']);
	});
});

describe('pathPart', () => {
	it('decodes a path part once, and keeps one that does not decode', () => {
		assert.equal(pathPart('FV%2D1'), 'FV-1');
		assert.equal(pathPart('%25'), '%');
		assert.equal(pathPart('%'), '%');
		assert.equal(pathPart('%E0%A4%A'), '%E0%A4%A');
	});
});
