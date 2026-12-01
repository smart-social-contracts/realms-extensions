import { test } from 'node:test';
import assert from 'node:assert/strict';
import { activeLabel, memberCount, membersLabel, realmStatus, registrationLabel } from './status.ts';

const quarters = [{ population: 14 }, { population: '3' }, {}];

test('the realm\'s own counts of proposals and votes reach the status', () => {
	const status = realmStatus({ status: 'alpha', open_registration: false }, quarters, { proposals: 11, votes: 151 });
	assert.equal(status.proposals_count, 11);
	assert.equal(status.votes_count, 151);
	assert.equal(status.users_count, 17);
	assert.equal(status.realm_stage, 'alpha');
});

test('a realm that reports no numbers leaves the counts undefined, which the page hides', () => {
	for (const numbers of [null, {}]) {
		const status = realmStatus({ status: 'alpha' }, quarters, numbers);
		assert.equal(status.proposals_count, undefined);
		assert.equal(status.votes_count, undefined);
	}
});

test('a realm with no proposals yet reports zeros, and zeros are shown', () => {
	const status = realmStatus({}, [], { proposals: 0, votes: 0 });
	assert.equal(status.proposals_count, 0);
	assert.equal(status.votes_count, 0);
	assert.equal(status.users_count, 0);
});

test('the realm\'s activity, open calls and cases reach the status; an older realm leaves them undefined', () => {
	const status = realmStatus({}, quarters, { proposals: 3, votes: 9, active: 37, active_since: 1000, tenders_open: 1, cases: 3 });
	assert.deepEqual(
		[status.active_count, status.active_since, status.tenders_open, status.cases_count],
		[37, 1000, 1, 3],
	);
	const older = realmStatus({}, quarters, { proposals: 3, votes: 9 });
	assert.equal(older.active_count, undefined);
	assert.equal(older.cases_count, undefined);
});

test('the active figure names its window: 30 days, or since when the log reaches', () => {
	const now = 100 * 86400;
	assert.equal(activeLabel(now - 30 * 86400, now), 'Active (30 days)');
	assert.equal(activeLabel(undefined, now), 'Active (30 days)');
	assert.equal(activeLabel(now - 2 * 86400, now), `Active since ${new Date((now - 2 * 86400) * 1000).toISOString().slice(0, 10)}`);
});

test('closed registration reads "By invitation", not "Closed": the join page asks for an invite code', () => {
	assert.equal(registrationLabel(false).text, 'By invitation');
	assert.equal(registrationLabel(true).text, 'Open');
});

test('a demo realm\'s simulated head count is the members the page shows, and says it is simulated', () => {
	const numbers = { proposals: 3, votes: 9, members: 850000, members_counted: 17, members_simulated: true };
	const status = realmStatus({}, quarters, numbers);
	assert.equal(status.users_count, 850000);
	assert.equal(status.users_simulated, true);
	assert.equal(membersLabel(status), 'Members (simulated)');
	// realm_settings counts the rows, a few thousand: the head count still stands for the members
	assert.equal(memberCount({ registered_users: 6012 }, status), 850000);
});

test('a realm that counts its members shows the count, whatever realm_numbers.members says', () => {
	const status = realmStatus({}, quarters, { proposals: 3, votes: 9, members: 17 });
	assert.equal(status.users_count, 17);
	assert.equal(status.users_simulated, false);
	assert.equal(membersLabel(status), 'Members');
	assert.equal(memberCount({ registered_users: 20 }, status), 20);
	assert.equal(memberCount({}, status), 17);
	assert.equal(memberCount(undefined, null), 0);
});
