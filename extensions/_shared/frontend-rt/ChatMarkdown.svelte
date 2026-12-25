<script lang="ts">
	/**
	 * A chat answer, drawn from the pieces parseChatMarkdown reads (_shared/frontend/safe-markdown.ts): every piece is
	 * text or an element Svelte builds, so nothing a member or a model writes becomes markup. `classes` gives each
	 * kind of piece the page's own class: pre, code, link, strong, em, h1, h2, h3, li, li-num.
	 */
	import { parseChatMarkdown, type MarkdownClasses } from '../frontend/safe-markdown.ts';
	import MarkdownSpans from './MarkdownSpans.svelte';

	let { text = '', classes = {} }: { text?: string; classes?: MarkdownClasses } = $props();

	const ELEMENT: Record<string, string> = { h1: 'h1', h2: 'h2', h3: 'h3', li: 'li', 'li-num': 'li' };
	let blocks = $derived(parseChatMarkdown(text));
</script>

<!-- No white space between pieces: the answer shows its own as written. -->
{#each blocks as block}{#if block.type === 'break'}<br />{:else if block.type === 'pre'}<pre class={classes.pre}><code>{block.text}</code></pre>{:else if block.type === 'line'}<MarkdownSpans spans={block.spans} {classes} />{:else}<svelte:element this={ELEMENT[block.type]} class={classes[block.type]}><MarkdownSpans spans={block.spans} {classes} /></svelte:element>{/if}{/each}
