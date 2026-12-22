<script lang="ts">
	import { formatInZone } from '../../../_shared/frontend/realm-time';
	import { dayOf, secondsOf, type RealmDay } from '../../../_shared/frontend/realm-day';

	/** A time as the day it falls on in the realm's time zone, the exact time and zone in its tooltip; a day the realm
	 *  replies as such (GGG 0.3.1, YYYY-MM-DD) as it is. */
	let { value, zone }: { value: RealmDay; zone: string } = $props();
	const seconds = $derived(secondsOf(value));
	const day = $derived(dayOf(value, zone));
</script>

{#if seconds !== null}
	<time datetime={new Date(seconds * 1000).toISOString()} title={formatInZone(seconds, zone)}>{day}</time>
{:else if day}
	<time datetime={day}>{day}</time>
{:else}
	—
{/if}
