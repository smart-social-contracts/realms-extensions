import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import {
	RESPONDENT_UNREAD,
	courtLabel,
	defaultChosen,
	descriptionReaders,
	operatingCourts,
	partyRef,
	peopleBehind,
	peopleOf,
	readersOf,
	readersSentence,
} from './readers.ts';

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

describe('a respondent whose people cannot be read', () => {
	const justice = { ok: true, department: { id: 'Justice', head: 'judy' }, positions: [{ holders: [{ user: 'elena' }] }] };
	const finance = { ok: true, department: { id: 'Finance', head: 'fred' }, positions: [{ holders: [{ user: 'elena' }] }] };
	/** The realm's answers, by department; a department it does not answer for reads as null, as a refusal does. */
	const realm = (answers: Record<string, any>) => async (_name: string, args: Record<string, unknown>) =>
		answers[String(args.department ?? args.organization)] ?? null;
	const court = [{ id: 'COURT-1', name: 'Court', operator: 'Department:Justice' }];

	it('is no respondent without people: the readers are not known', async () => {
		assert.equal(await peopleBehind('Department:Finance', realm({})), null);
		assert.equal(await peopleBehind('Organization:acme', realm({})), null);
		assert.deepEqual(await peopleBehind('Department:Finance', realm({ Finance: finance })), ['fred', 'elena']);
		assert.deepEqual(await peopleBehind('User:bob', realm({})), ['bob']);
	});

	it('leaves no readers to send the description to', async () => {
		assert.equal(await readersOf('carla', court, 'Department:Finance', realm({ Justice: justice })), null);
		// Read, the respondent's people are left out: elena sits at the court and in Finance.
		assert.deepEqual(await readersOf('carla', court, 'Department:Finance', realm({ Justice: justice, Finance: finance })), ['judy']);
	});

	it('is told plainly, and the page sends nothing privately then', () => {
		assert.match(RESPONDENT_UNREAD, /could not be read/);
		const page = readFileSync(new URL('./JusticeLitigation.svelte', import.meta.url), 'utf8');
		assert.match(page, /if \(others === null\) \{[^}]*createNote = RESPONDENT_UNREAD;\s*return;/);
		assert.match(page, /respondentUnread = found === null;/);
		assert.match(page, /data-testid="jl-respondent-unread">\{RESPONDENT_UNREAD\}/);
	});

	it('does not stop a court whose people cannot be read: it adds no reader', async () => {
		const two = [...court, { id: 'COURT-2', name: 'Other', operator: 'Organization:gone' }];
		assert.deepEqual(await readersOf('carla', two, 'User:bob', realm({ Justice: justice })), ['judy', 'elena']);
	});
});
