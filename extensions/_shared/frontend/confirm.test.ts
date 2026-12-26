import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { askToConfirm } from './confirm.ts';

const ask = { title: 'Confirm send', body: 'Send 5 REALM?', confirmLabel: 'Send', danger: true };

describe('askToConfirm', () => {
	it("takes the host dialog's answer", async () => {
		let shown: any;
		const ctx = { openModal: async (p: any) => ((shown = p), { actionId: 'confirm' }) };
		assert.equal(await askToConfirm(ctx, ask), 'confirmed');
		assert.deepEqual(shown.actions.map((a: any) => a.id), ['cancel', 'confirm']);
		assert.equal(await askToConfirm({ openModal: async () => ({ actionId: 'cancel' }) }, ask), 'declined');
	});

	it('asks through the browser where the host has no dialog, and is never yes by default', async () => {
		let text = '';
		assert.equal(await askToConfirm({}, ask, (t) => ((text = t), false)), 'declined');
		assert.equal(text, 'Confirm send\n\nSend 5 REALM?');
		assert.equal(await askToConfirm({}, ask, () => true), 'confirmed');
		assert.equal(await askToConfirm({}, ask, undefined), 'unavailable');
	});

	it('says when no dialog could be shown', async () => {
		assert.equal(await askToConfirm({ openModal: async () => { throw new Error('refused'); } }, ask), 'unavailable');
		assert.equal(await askToConfirm({ openModal: async () => undefined }, ask), 'unavailable');
		assert.equal(await askToConfirm({}, ask, () => { throw new Error('blocked'); }), 'unavailable');
	});
});
