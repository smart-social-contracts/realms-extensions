<script lang="ts">
	/**
	 * A document, drawn from the pieces parseDocMarkdown reads (_shared/frontend/safe-markdown.ts): every piece is
	 * text or an element Svelte builds, so nothing a member writes becomes markup. `classes` gives each kind of piece
	 * the page's own class: pre, hr, h1, h2, h3, p, quote, ul, ol, li, code, link, strong, em.
	 */
	import { parseDocMarkdown, type MarkdownClasses } from '../frontend/safe-markdown.ts';
	import MarkdownSpans from './MarkdownSpans.svelte';

	let { text = '', classes = {} }: { text?: string; classes?: MarkdownClasses } = $props();

	let blocks = $derived(parseDocMarkdown(text));
</script>

{#each blocks as block}
	{#if block.type === 'pre'}
		<pre class={classes.pre}><code>{block.text}</code></pre>
	{:else if block.type === 'hr'}
		<hr class={classes.hr} />
	{:else if block.type === 'quote'}
		<blockquote class={classes.quote}>{#each block.lines as spans, i}{#if i > 0}<br />{/if}<MarkdownSpans {spans} {classes} />{/each}</blockquote>
	{:else if block.type === 'ul' || block.type === 'ol'}
		<svelte:element this={block.type} class={classes[block.type]}>
			{#each block.items as spans}<li class={classes.li}><MarkdownSpans {spans} {classes} /></li>{/each}
		</svelte:element>
	{:else}
		<svelte:element this={block.type} class={classes[block.type]}><MarkdownSpans spans={block.spans} {classes} /></svelte:element>
	{/if}
{/each}
