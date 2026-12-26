/**
 * Who reads a private dispute's description: the claimant, and the people of the courts the claimant chooses, taken from
 * the realm (court_list, then the department or organization that runs each court). Never a department picked by its
 * name, and never the respondent: the respondent's people are left out even when they sit at a chosen court.
 */

export interface Court {
	id: string;
	name: string;
	/** Who runs it: ``Department:<id>`` or ``Organization:<id>``. */
	operator: string;
	level?: string;
	status?: string;
}

/** The courts a dispute may go to: those not closed. */
export function operatingCourts(courts: Court[]): Court[] {
	return courts.filter((court) => court.status !== 'closed');
}

/** The courts chosen before the member chooses: the only one, when the realm has one operating court; else none. */
export function defaultChosen(courts: Court[]): string[] {
	const open = operatingCourts(courts);
	return open.length === 1 ? [open[0].id] : [];
}

/** A court as the picker names it: its name, and who runs it. */
export function courtLabel(court: Court): string {
	return `${court.name || court.id}, run by ${court.operator}`;
}

/** The principals behind a party or a court's operator, from department_get (its head and seat holders) or
 *  organization_get (its admins and seat holders). */
export function peopleOf(reply: any): string[] {
	if (!reply) return [];
	const holders = (reply.positions ?? []).flatMap((p: any) => (p.holders ?? []).map((h: any) => h.user));
	const own = reply.department ? [reply.department.head] : reply.organization ? (reply.organization.admins ?? []) : [];
	return [...new Set([...own, ...holders].filter((p): p is string => typeof p === 'string' && !!p))];
}

/** The readers besides the claimant ``me``: the people of the chosen courts' operators, less ``me`` and less the
 *  respondent's people. */
export function descriptionReaders(me: string, operatorsPeople: string[][], respondentPeople: string[]): string[] {
	const out = new Set(respondentPeople);
	out.add(me);
	return [...new Set(operatorsPeople.flat())].filter((p) => !out.has(p));
}

/** ``Kind:id`` of a reference, or a user's principal as ``User:<principal>``. */
export function partyRef(text: string): string {
	const typed = text.trim();
	return typed.includes(':') ? typed : `User:${typed}`;
}

/** What the member reads about who can read the description, for the ``chosen`` courts and their ``readers``. */
export function readersSentence(chosen: Court[], readers: string[]): string {
	if (!chosen.length) return 'Choose the court or courts your dispute may go to: only their people can read the description.';
	const names = chosen.map((court) => `${court.name || court.id} (${court.operator})`).join(', ');
	if (!readers.length) {
		return `Nobody at ${names} can read it but the other party, so the description cannot be sent privately: choose another court, or file without a description.`;
	}
	return `The description is encrypted in your browser for you and the ${readers.length} ${readers.length === 1 ? 'person' : 'people'} of ${names} listed below. The other party, and a court you do not choose, cannot read it.`;
}
