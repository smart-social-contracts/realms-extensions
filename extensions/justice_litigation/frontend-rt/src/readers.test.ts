import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { courtLabel, defaultChosen, descriptionReaders, operatingCourts, partyRef, peopleOf, readersSentence } from './readers.ts';

const courts = [
	{ id: 'COURT-1', name: 'Agora Appeals Court', operator: 'Department:Justice', status: 'active' },
	{ id: 'COURT-2', name: 'North Court', operator: 'Department:Justice', status: 'active' },
	{ id: 'COURT-3', name: 'Old Court', operator: 'Organization:arbitra', status: 'closed' },
];

describe('the courts a private dispute may go to', () => {
	it('are the operating ones, by name with who runs them, none chosen unless there is only one', () => {
		assert.deepEqual(operatingCourts(courts).map((c) => c.id), ['COURT-1', 'COURT-2']);
		assert.deepEqual(defaultChosen(courts), []);
		assert.deepEqual(defaultChosen([courts[1], courts[2]]), ['COURT-2']);
		assert.deepEqual(defaultChosen([courts[2]]), []);
		assert.equal(courtLabel(courts[1]), 'North Court, run by Department:Justice');
	});
});

describe('the readers of a private description', () => {
	const justice = { department: { id: 'Justice', head: 'judy' }, positions: [{ holders: [{ user: 'elena' }, { user: 'clerk' }] }] };
	const arbitra = { organization: { id: 'arbitra', admins: ['ann'] }, positions: [{ holders: [{ user: 'arb' }] }] };

	it('are the people of the chosen courts, taken from the realm, not a department named like justice', () => {
		assert.deepEqual(peopleOf(justice), ['judy', 'elena', 'clerk']);
		assert.deepEqual(peopleOf(arbitra), ['ann', 'arb']);
		assert.deepEqual(descriptionReaders('bob', [peopleOf(justice), peopleOf(arbitra)], []), ['judy', 'elena', 'clerk', 'ann', 'arb']);
	});

	it("leave out the respondent and the respondent's people, also when they sit at the court", () => {
		assert.deepEqual(descriptionReaders('bob', [peopleOf(justice)], ['elena']), ['judy', 'clerk']);
		assert.deepEqual(descriptionReaders('bob', [peopleOf(justice)], peopleOf(justice)), []);
		assert.equal(partyRef('elena'), 'User:elena');
		assert.equal(partyRef('Department:Justice'), 'Department:Justice');
	});

	it('are named to the member, and a description nobody else could read is not sent as private', () => {
		assert.match(readersSentence([courts[1]], ['judy', 'clerk']), /2 people of North Court \(Department:Justice\)/);
		assert.match(readersSentence([courts[1]], ['judy', 'clerk']), /a court you do not choose, cannot read it/);
		assert.match(readersSentence([courts[1]], []), /cannot be sent privately/);
		assert.match(readersSentence([], []), /Choose the court/);
	});
});
