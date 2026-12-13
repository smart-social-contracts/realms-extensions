import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
	PASSPORT_VERIFICATION_PATH,
	citizenshipActionTarget,
	citizenshipFromRealm,
	passportVerified,
	citizenshipNextActions,
	citizenshipSteps,
	isPassportVerificationAvailable,
	decimalsBySymbol,
	invoiceFromRealm,
	membershipStatus,
	notificationFromRealm,
	senderName,
} from './helpers.ts';

const agoraInstalled = ['member_dashboard', 'welcome', 'voting', 'role_manager'];
const syntropiaInstalled = [...agoraInstalled, 'passport_verification'];

const pendingMembership = {
	status: 'pending',
	invoice_paid: false,
	total_invoices: 1,
};

describe('isPassportVerificationAvailable', () => {
	it('agora-like: absent extension and no passport_zk requirement → hidden', () => {
		assert.equal(isPassportVerificationAvailable({ installed: agoraInstalled }), false);
		assert.equal(isPassportVerificationAvailable({ installed: [] }), false);
		assert.equal(isPassportVerificationAvailable({}), false);
	});

	it('Syntropia-like: installed passport_verification → available', () => {
		assert.equal(isPassportVerificationAvailable({ installed: syntropiaInstalled }), true);
	});

	it('treats identity_requirements passport_zk as equivalent', () => {
		assert.equal(
			isPassportVerificationAvailable({
				installed: agoraInstalled,
				identityRequirements: ['registration_code', 'passport_zk'],
			}),
			true,
		);
	});

	it('reads installed_extensions from the citizenship payload (runtime, no rebuild)', () => {
		assert.equal(
			isPassportVerificationAvailable({}, { installed_extensions: syntropiaInstalled }),
			true,
		);
		assert.equal(
			isPassportVerificationAvailable({}, { installed_extensions: agoraInstalled }),
			false,
		);
	});
});

describe('citizenshipSteps', () => {
	it('agora-like: no verify_passport step; invoice is the only step', () => {
		const steps = citizenshipSteps(pendingMembership, { installed: agoraInstalled });
		assert.equal(steps.showPassport, false);
		assert.equal(steps.invoice, false);
		assert.equal(steps.done, 0);
		assert.equal(steps.total, 1);
	});

	it('with passport_verification: the passport is offered, not counted as a step', () => {
		const steps = citizenshipSteps(pendingMembership, { installed: syntropiaInstalled });
		assert.equal(steps.showPassport, true);
		assert.equal(steps.invoice, false);
		assert.equal(steps.done, 0);
		assert.equal(steps.total, 1);
	});

	it('a paid invoice completes the steps, with or without passport_verification', () => {
		for (const installed of [agoraInstalled, syntropiaInstalled]) {
			const steps = citizenshipSteps({ ...pendingMembership, invoice_paid: true, paid_invoices: 1 }, { installed });
			assert.equal(steps.showPassport, installed === syntropiaInstalled);
			assert.equal(steps.invoice, true);
			assert.equal(steps.done, 1);
			assert.equal(steps.total, 1);
		}
	});

	it('does not offer the passport when the extension is absent', () => {
		const steps = citizenshipSteps(
			{ ...pendingMembership, invoice_paid: true, paid_invoices: 1 },
			{ installed: agoraInstalled },
		);
		assert.equal(steps.showPassport, false);
		assert.equal(steps.invoice, true);
		assert.equal(steps.done, 1);
		assert.equal(steps.total, 1);
	});

	it('a member who was never billed has no invoice step', () => {
		const steps = citizenshipSteps(citizenshipFromRealm({ status: 'active' }, [], agoraInstalled), {
			installed: agoraInstalled,
		});
		assert.equal(steps.showInvoice, false);
		assert.equal(steps.total, 0);
	});
});

const invoice = (status: string) => ({ id: `INV-${status}`, amount: 5, symbol: 'AGR', status });

describe('membershipStatus', () => {
	it('is the realm\'s record of the member', () => {
		assert.equal(membershipStatus('active'), 'active');
		assert.equal(membershipStatus('inactive'), 'pending');
		assert.equal(membershipStatus('suspended'), 'suspended');
		assert.equal(membershipStatus('banned'), 'banned');
		assert.equal(membershipStatus(''), '');
	});
});

describe('citizenshipFromRealm', () => {
	it('a member with no invoice is active and owes nothing', () => {
		const card = citizenshipFromRealm({ status: 'active' }, [], agoraInstalled);
		assert.equal(card.status, 'active');
		assert.equal(card.invoice_paid, true);
		assert.equal(card.total_invoices, 0);
	});

	it('an unpaid invoice is owed and does not change the activation', () => {
		for (const status of ['pending', 'overdue']) {
			const card = citizenshipFromRealm({ status: 'active' }, [invoice('paid'), invoice(status)], agoraInstalled);
			assert.equal(card.status, 'active');
			assert.equal(card.invoice_paid, false);
			assert.equal(card.owed_invoices, 1);
			assert.equal(card.paid_invoices, 1);
		}
	});

	it('a cancelled invoice is not owed', () => {
		const card = citizenshipFromRealm({ status: 'active' }, [invoice('cancelled')], agoraInstalled);
		assert.equal(card.invoice_paid, true);
		assert.equal(citizenshipSteps(card, { installed: agoraInstalled }).showInvoice, false);
	});

	it('paying does not activate a member the realm holds inactive', () => {
		const card = citizenshipFromRealm({ status: 'inactive' }, [invoice('paid')], agoraInstalled);
		assert.equal(card.status, 'pending');
		assert.equal(card.invoice_paid, true);
	});

	it('passport_verification never holds an active member back: nothing read says a passport was verified', () => {
		assert.equal(citizenshipFromRealm({ status: 'active' }, [], syntropiaInstalled).status, 'active');
		assert.equal(citizenshipFromRealm({ status: 'inactive' }, [], syntropiaInstalled).status, 'pending');
	});
});

describe('citizenshipNextActions', () => {
	it('an active member who owes an invoice is still asked to pay it', () => {
		const card = citizenshipFromRealm({ status: 'active' }, [invoice('pending')], agoraInstalled);
		assert.deepEqual(
			citizenshipNextActions(card, { installed: agoraInstalled }).map((action) => action.labelKey),
			['citizenship_pay_invoice'],
		);
		assert.deepEqual(citizenshipNextActions(citizenshipFromRealm({ status: 'active' }, [], agoraInstalled)), []);
	});


	it('agora-like: no verify_passport action; invoices stay available', () => {
		const actions = citizenshipNextActions(pendingMembership, { installed: agoraInstalled });
		assert.deepEqual(
			actions.map((action) => action.id),
			['invoices'],
		);
		assert.equal(actions[0]?.tone, 'primary');
	});

	it('Syntropia-like: verify_passport is shown and still navigates to the extension', () => {
		const actions = citizenshipNextActions(pendingMembership, { installed: syntropiaInstalled });
		assert.equal(actions[0]?.id, 'verify_passport');
		assert.equal(actions[1]?.id, 'invoices');
		assert.deepEqual(citizenshipActionTarget('verify_passport'), {
			kind: 'navigate',
			path: PASSPORT_VERIFICATION_PATH,
		});
		assert.equal(PASSPORT_VERIFICATION_PATH, '/extensions/passport_verification');
	});
});

describe('App.svelte wires the runtime gate', () => {
	it('renders the passport step only when showPassport is true', () => {
		const dir = dirname(fileURLToPath(import.meta.url));
		const source = readFileSync(join(dir, '..', 'App.svelte'), 'utf8');
		assert.match(source, /steps\.showPassport/);
		assert.match(source, /steps\.showInvoice/);
		assert.match(source, /citizenshipActionTarget/);
		assert.equal(source.includes("ctx?.navigate('/extensions/passport_verification')"), false);
	});
});

describe('invoiceFromRealm', () => {
	const catalog = [{ symbol: 'ckBTC', decimals: 8 }];
	const fee = { id: 'INV-11', amount: 8600000000, symbol: 'DEMO', status: 'paid', reason: 'Waste collection fee 2026' };

	it("reads the realm's own currency, which no catalog lists, in whole units", () => {
		const decimals = decimalsBySymbol(catalog, { accounting_currency: 'DEMO', accounting_currency_decimals: 8 });
		assert.equal(invoiceFromRealm(fee, decimals).amount, '86');
		assert.equal(invoiceFromRealm(fee, decimalsBySymbol(catalog)).amount, '8600000000'); // unknown: raw units
	});

	it("keeps the catalog's decimals for a currency it lists", () => {
		const decimals = decimalsBySymbol(catalog, { accounting_currency: 'ckBTC', accounting_currency_decimals: 2 });
		assert.equal(decimals.get('ckBTC'), 8);
	});

	it('names a tax bill by its declaration', () => {
		const ibi = { ...fee, id: 'INV-12', reason: 'TaxDeclaration:TD-12' };
		assert.equal(invoiceFromRealm(ibi, new Map()).metadata, 'Tax declaration TD-12');
		assert.equal(invoiceFromRealm(fee, new Map()).metadata, 'Waste collection fee 2026');
	});
});

describe('the passport row reads the member identities from me', () => {
	it('a verified passport, and only that, counts', () => {
		assert.equal(passportVerified([{ kind: 'passport', issuer: 'ic-passport-proof', status: 'verified' }]), true);
		assert.equal(passportVerified([{ kind: 'passport', status: 'pending' }]), false);
		assert.equal(passportVerified([{ kind: 'email', status: 'verified' }]), false);
		assert.equal(passportVerified(), false);
		const c = citizenshipFromRealm({ status: 'active' }, [], ['passport_verification'], [
			{ kind: 'passport', status: 'verified' },
		]);
		assert.equal(c.passport_verified, true);
		assert.equal(citizenshipFromRealm({}, [], ['passport_verification']).passport_verified, false);
	});

	it('a member the registry verified is verified, and is not asked for a passport', () => {
		const installed = ['passport_verification'];
		const ctx = { installedExtensions: installed };
		const of = (...identities: { kind: string; status: string }[]) => citizenshipFromRealm({ status: 'active' }, [], installed, identities);
		const registry = { kind: 'registry', status: 'verified' };
		const passport = { kind: 'passport', status: 'verified' };
		assert.equal(of(registry).registry_verified, true);
		assert.equal(of(passport).registry_verified, false);
		assert.equal(of({ kind: 'registry', status: 'pending' }).registry_verified, false);
		assert.equal(citizenshipSteps(of(), ctx).showPassport, true);
		assert.equal(citizenshipSteps(of(registry), ctx).showPassport, false);
		assert.equal(citizenshipSteps(of(registry, passport), ctx).showPassport, true);
		assert.deepEqual(citizenshipNextActions(of(registry), ctx).filter((a) => a.id === 'verify_passport'), []);
		assert.equal(citizenshipNextActions(of(), ctx).some((a) => a.id === 'verify_passport'), true);
	});

	it('the verified state replaces the button in the passport row', () => {
		const source = readFileSync(new URL('../App.svelte', import.meta.url), 'utf8');
		assert.match(source, /citizenship\.passport_verified/);
		assert.match(source, /citizenship_passport_verified_hint/);
	});
});

describe('a message says who sent it', () => {
	it('names the sender and their seats, as notification_list gives them in from', () => {
		assert.equal(senderName({ name: 'Laia Ferrer', seats: ['Head of Economy'] }), 'Laia Ferrer · Head of Economy');
		assert.equal(senderName({ name: 'Pau Ribes', seats: ['Head of Infrastructure', 'Judge'] }),
			'Pau Ribes · Head of Infrastructure, Judge');
		assert.equal(senderName({ name: 'Marina', seats: [] }), 'Marina');
		const row = notificationFromRealm({ id: 'N-1', sender: 'n7rwu-6c', from: { name: 'Laia Ferrer', seats: ['Head of Economy'] } });
		assert.equal(row.sender_name, 'Laia Ferrer · Head of Economy');
		assert.equal(row.sender, 'n7rwu-6c');
	});

	it('names an office and who sent it, a realm and a quarter', () => {
		assert.equal(senderName({ kind: 'office', name: 'Economy', by: 'Laia Ferrer' }), 'Economy · Laia Ferrer');
		assert.equal(senderName({ kind: 'realm', name: 'València' }), 'València');
		assert.equal(senderName({ kind: 'realm', name: '' }), 'Realm');
		assert.equal(senderName({ kind: 'quarter', name: 'Russafa' }), 'Russafa');
	});

	it('is empty without a card (a realm before the card, or its own canister), so the principal shows', () => {
		assert.equal(senderName(null), '');
		assert.equal(senderName(undefined), '');
		assert.equal(notificationFromRealm({ id: 'N-2', sender: 'n7rwu-6c' }).sender_name, '');
	});
});
