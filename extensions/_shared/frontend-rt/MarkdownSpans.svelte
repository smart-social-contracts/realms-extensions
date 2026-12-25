<script lang="ts">
	/** The inline pieces of a text (see _shared/frontend/safe-markdown.ts): text, code, bold, italics and links. */
	import type { MarkdownClasses, Span } from '../frontend/safe-markdown.ts';
	import MarkdownSpans from './MarkdownSpans.svelte';

	let { spans = [], classes = {} }: { spans?: Span[]; classes?: MarkdownClasses } = $props();
</script>

<!-- No white space between pieces: the text shows its own as written. -->
{#each spans as span}{#if span.type === 'strong'}<strong class={classes.strong}><MarkdownSpans spans={span.spans} {classes} /></strong>{:else if span.type === 'em'}<em class={classes.em}><MarkdownSpans spans={span.spans} {classes} /></em>{:else if span.type === 'code'}<code class={classes.code}>{span.text}</code>{:else if span.type === 'link'}<a href={span.href} class={classes.link} target="_blank" rel="noopener noreferrer nofollow"><MarkdownSpans spans={span.spans} {classes} /></a>{:else}{span.text}{/if}{/each}
