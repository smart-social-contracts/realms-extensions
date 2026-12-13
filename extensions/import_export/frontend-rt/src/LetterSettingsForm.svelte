<script lang="ts">
	import { MAX_LETTER_DAYS, type LetterSettings } from './letterSettings.ts';
	import { LETTER_LANGUAGES, defaultOffice } from './letterText.ts';

	let { settings = $bindable(), realmName, disabled }: { settings: LetterSettings; realmName: string; disabled: boolean } = $props();

	const field = 'mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg text-sm disabled:opacity-50';
</script>

<div class="grid gap-3 sm:grid-cols-2 mb-4">
	<label class="text-sm text-gray-700">
		Language
		<select bind:value={settings.language} {disabled} class={field} data-testid="letter-language">
			{#each LETTER_LANGUAGES as l}
				<option value={l.id}>{l.name}</option>
			{/each}
		</select>
		<span class="text-xs text-gray-500">Two lines at the foot say the same in the other languages.</span>
	</label>
	<label class="text-sm text-gray-700">
		Days the code works
		<input type="number" min="1" max={MAX_LETTER_DAYS} step="1" bind:value={settings.days} {disabled} class={field} data-testid="letter-days" />
		<span class="text-xs text-gray-500">Counted from the letter's date, the post included.</span>
	</label>
	<label class="text-sm text-gray-700">
		Signed by
		<input type="text" bind:value={settings.office} {disabled} placeholder={defaultOffice(settings.language, realmName)} class={field} data-testid="letter-office" />
		<span class="text-xs text-gray-500">An office, not a person.</span>
	</label>
	<label class="text-sm text-gray-700">
		Contact for questions and lost letters
		<input type="text" bind:value={settings.contact} {disabled} placeholder="Phone, email or address" class={field} data-testid="letter-contact" />
	</label>
</div>
