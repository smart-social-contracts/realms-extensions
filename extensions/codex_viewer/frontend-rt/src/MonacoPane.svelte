<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	import type * as Monaco from 'monaco-editor';

	export interface LineRange {
		startLine: number;
		endLine: number;
	}

	export interface SelectionInfo {
		startLine: number;
		endLine: number;
		text: string;
	}

	let {
		loadMonaco = undefined,
		code = '',
		language = 'python',
		readOnly = true,
		theme = 'vs',
		initialRange = null,
		onSelectionChange = undefined,
		minimapEnabled = true,
		wordWrap = false,
	}: {
		/** The host's `ctx.ui.loadMonaco`: the realm's website serves the editor. One too old to have it gets the plain text. */
		loadMonaco?: () => Promise<typeof Monaco>;
		code?: string;
		language?: string;
		readOnly?: boolean;
		theme?: string;
		initialRange?: LineRange | null;
		onSelectionChange?: (selection: SelectionInfo | null) => void;
		minimapEnabled?: boolean;
		wordWrap?: boolean;
	} = $props();

	let container: HTMLDivElement | undefined = $state();
	let editor: Monaco.editor.IStandaloneCodeEditor | undefined = $state();
	let monacoApi: typeof Monaco | undefined = $state();
	let loadError = $state('');
	let selectionListener: Monaco.IDisposable | undefined = $state();
	let appliedInitialRangeKey = $state('');

	function readSelection(model: Monaco.editor.ITextModel, selection: Monaco.Selection): SelectionInfo {
		const startLine = selection.startLineNumber;
		const endLine = selection.endLineNumber;
		const text = model.getValueInRange(selection);
		return { startLine, endLine, text };
	}

	function applyInitialRange(range: LineRange) {
		if (!editor || !monacoApi) return;
		const model = editor.getModel();
		if (!model) return;

		const startLine = Math.max(1, Math.min(range.startLine, model.getLineCount()));
		const endLine = Math.max(startLine, Math.min(range.endLine, model.getLineCount()));
		const monacoRange = new monacoApi.Range(
			startLine,
			1,
			endLine,
			model.getLineMaxColumn(endLine),
		);
		editor.setSelection(monacoRange);
		editor.revealRangeInCenter(monacoRange);
		editor.focus();
		onSelectionChange?.(readSelection(model, monacoRange));
	}

	onMount(() => {
		let disposed = false;

		(async () => {
			if (!container) return;
			try {
				if (!loadMonaco) throw new Error("This realm's website is an older release, without the editor.");
				const monaco = await loadMonaco();
				if (disposed || !container) return;

				monacoApi = monaco;
				monaco.editor.setTheme(theme);

				editor = monaco.editor.create(container, {
					value: code,
					language,
					readOnly,
					theme,
					automaticLayout: true,
					minimap: { enabled: minimapEnabled },
					scrollBeyondLastLine: false,
					fontSize: 13,
					lineNumbers: 'on',
					renderLineHighlight: 'all',
					wordWrap: wordWrap ? 'on' : 'off',
					padding: { top: 12, bottom: 12 },
					scrollbar: {
						verticalScrollbarSize: 10,
						horizontalScrollbarSize: 10,
					},
				});

				selectionListener = editor.onDidChangeCursorSelection(() => {
					const model = editor?.getModel();
					const selection = editor?.getSelection();
					if (!model || !selection || selection.isEmpty()) {
						onSelectionChange?.(null);
						return;
					}
					onSelectionChange?.(readSelection(model, selection));
				});
			} catch (e: unknown) {
				loadError = e instanceof Error ? e.message : String(e);
			}
		})();

		return () => {
			disposed = true;
		};
	});

	$effect(() => {
		if (!editor) return;
		const model = editor.getModel();
		if (model && code !== model.getValue()) {
			editor.setValue(code);
		}
	});

	$effect(() => {
		if (!editor || !monacoApi) return;
		const model = editor.getModel();
		if (!model) return;
		const currentLanguage =
			typeof model.getLanguageId === 'function'
				? model.getLanguageId()
				: (monacoApi.editor as { getModelLanguage?: (m: Monaco.editor.ITextModel) => string })
						.getModelLanguage?.(model);
		if (currentLanguage && currentLanguage !== language) {
			monacoApi.editor.setModelLanguage(model, language);
		}
	});

	$effect(() => {
		editor?.updateOptions({ readOnly });
	});

	$effect(() => {
		editor?.updateOptions({
			minimap: { enabled: minimapEnabled },
			wordWrap: wordWrap ? 'on' : 'off',
		});
	});

	$effect(() => {
		monacoApi?.editor.setTheme(theme);
	});

	$effect(() => {
		if (!editor || !initialRange) return;
		const key = `${initialRange.startLine}-${initialRange.endLine}:${code.length}`;
		if (key === appliedInitialRangeKey) return;
		appliedInitialRangeKey = key;
		applyInitialRange(initialRange);
	});

	onDestroy(() => {
		selectionListener?.dispose();
		editor?.dispose();
		editor = undefined;
	});
</script>

{#if loadError}
	<div class="monaco-error">
		<p>Failed to load code editor.</p>
		<pre>{loadError}</pre>
	</div>
	<pre class="plain-text">{code}</pre>
{:else}
	<div class="monaco-host" bind:this={container}></div>
{/if}

<style>
	.monaco-host {
		width: 100%;
		height: 100%;
		min-height: 0;
	}

	.monaco-error {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 24px;
		background: #f3f3f3;
		color: #b91c1c;
		font-size: 0.875rem;
		text-align: center;
	}

	.plain-text {
		margin: 0;
		padding: 12px;
		overflow: auto;
		font-size: 0.75rem;
	}

	.monaco-error pre {
		margin-top: 8px;
		font-size: 0.75rem;
		color: #6b7280;
		white-space: pre-wrap;
		max-width: 100%;
	}
</style>
