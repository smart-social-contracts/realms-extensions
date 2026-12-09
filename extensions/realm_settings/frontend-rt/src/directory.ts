/**
 * Whether the realm is unlisted (realms-gos `Realm.unlisted`): the registries that list it keep it off their directory
 * and their globe. Not private: anyone with its address still reaches it.
 */
export type DirectorySetting = {
	/** Whether the screen offers the setting. */
	shown: boolean;
	unlisted: boolean;
};

/**
 * The setting as the realm reports it. A realm that says nothing runs a release from before the setting: the screen
 * hides it, so it never sends a field that realm would refuse. A quarter has no listing of its own (its capital's is
 * the listing), so it is not offered there either.
 */
export function directorySettingOf(realm: Record<string, unknown>): DirectorySetting {
	const known = typeof realm.unlisted === 'boolean';
	const quarter = realm.is_quarter === true && realm.is_capital !== true;
	return { shown: known && !quarter, unlisted: realm.unlisted === true };
}
