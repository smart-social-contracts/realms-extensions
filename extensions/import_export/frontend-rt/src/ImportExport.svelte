<script lang="ts">
	import { untrack } from 'svelte';
	import { description as extensionDescription } from '../../manifest.json';
	import type { ImportRecord } from '../../../_shared/frontend/import-order.ts';
	import { ownFile } from '../../../_shared/frontend/own-library.ts';
	import { ENTITY_TYPES } from './entities.ts';
	import {
		LETTER_BATCH,
		emptyJob,
		etaSeconds,
		fingerprintJson,
		formatEta,
		keptLetters,
		nextMintBatch,
		ownJob,
		parseCitizenRows,
		stillWorks,
		storedJob,
		type CitizenRow,
		type LetterJobState,
		type MintedLetter,
	} from './letterJob.ts';
	import { letterJoinPreview, letterJoinUrlFromWindow } from './letterJoinUrl.ts';
	import {
		DEFAULT_LETTER_SETTINGS,
		isDemoRealm,
		letterExpiry,
		letterSettingsError,
		type LetterSettings,
	} from './letterSettings.ts';
	import { clearLetterJob, loadLetterJob, saveLetterJob } from './letterStore.ts';
	import { letterText } from './letterText.ts';
	import LetterLookup from './LetterLookup.svelte';
	import LetterSettingsForm from './LetterSettingsForm.svelte';
	import {
		DOWNLOAD_GAP_MS,
		TOO_LONG,
		accentOf,
		downloadLetterPdf,
		loadLogoBytes,
		renderLetterPdfInWorker,
		type LetterBranding,
	} from './letterPdf.ts';

	let { ctx }: { ctx: any } = $props();

	const cn = $derived(ctx.theme?.cn ?? ((...classes: string[]) => classes.filter(Boolean).join(' ')));

	type TabId = 'export' | 'import' | 'citizens';

	interface ImportPreview {
		valid: boolean;
		totalEntities: number;
		totalCodexes: number;
		typeCounts: Record<string, number>;
		entities: ImportRecord[];
		codexes: ImportRecord[];
		error?: string;
		citizenFormat?: boolean;
	}

	let activeTab: TabId = $state('import');

	function addToast(text: string, type: 'success' | 'error' = 'success') {
		const level = type === 'error' ? 'error' : 'success';
		if (typeof ctx.notify === 'function') {
			ctx.notify(level, text);
			return;
		}
		console.warn('[extension]', level, text);
	}

	const entityIcons: Record<string, string> = {
		Codex: '📚', Organization: '🏢', Proposal: '🗳️', User: '👤', Vote: '✅',
		Department: '🏛️', Fund: '💰', LedgerEntry: '🧾',
	};

	const entityImportPlaceholder =
		'[{"_type":"Organization","_id":1,"name":"Example"}]';

	const citizenImportPlaceholder =
		'[{"id":"cit-001","name":"Alice","address":"1 Main Street","quarter":"Q1"}]';

	const entityTypes = ENTITY_TYPES;
	let selectedType = $state(ENTITY_TYPES[0]);
	const USER_BATCH = 200;

	// Export
	let exporting = $state(false);
	let exportResult: any | null = $state(null);

	// Entity import
	let importMode: 'file' | 'editor' = $state('file');
	let importText = $state('');
	let importFileName = $state('');
	let importPreview: ImportPreview | null = $state(null);
	let importing = $state(false);
	let importResult: any | null = $state(null);
	let fileInput: HTMLInputElement | undefined = $state();
	let dragOver = $state(false);

	let citizenFileInput: HTMLInputElement | undefined = $state();
	let letterJob: LetterJobState | null = $state(null);
	let letterRunning = $state(false);
	let letterError: string | null = $state(null);
	let letterRowErrors: { index: number; id?: string; error: string }[] = $state([]);
	let savedLetterJob: LetterJobState | null = $state(null);
	let letterSettings: LetterSettings = $state({ ...DEFAULT_LETTER_SETTINGS });
	let letterBranding: LetterBranding = $state({ realmName: '' });
	let demoRealm = false;

	function isCitizenCensusFormat(records: ImportRecord[]): boolean {
		if (!records.length) return false;
		const head = records.slice(0, Math.min(5, records.length));
		return head.every((r) => typeof r.id === 'string' && r.id && !r._type);
	}

	// Citizen census
	let citizenJson = $state('');
	let citizenStatus: any = $state(null);
	let pendingInvites: any[] = $state([]);
	let pendingTotal = $state(0);
	let pendingLoading = $state(false);
	let showPending = $state(false);

	async function call(name: string, args: Record<string, unknown> = {}, read = true) {
		const res = await (read ? ctx.read(name, args) : ctx.run(name, args));
		if (!res.ok) throw new Error(res.error);
		return res;
	}

	async function pages(name: string, args: Record<string, unknown>, key: string, read = true): Promise<any[]> {
		const out: any[] = [];
		let from: number | null = 1;
		while (from) {
			const res = await call(name, { ...args, from, count: 500 }, read);
			out.push(...res[key]);
			from = res.next;
		}
		return out;
	}

	// ── Export ──

	async function exportEntities(all = false) {
		exporting = true;
		exportResult = null;
		try {
			const entities: ImportRecord[] = [];
			const codexes: ImportRecord[] = [];
			for (const entity of all ? entityTypes : [selectedType]) {
				for (const row of await pages('realm_export', { entity }, 'rows')) {
					(entity === 'Codex' ? codexes : entities).push({ _type: entity, ...row });
				}
			}
			exportResult = { entities, codexes, total_entities: entities.length, total_codexes: codexes.length };
			addToast(`Exported ${entities.length} entities`);
		} catch (e: any) {
			addToast(e?.message || 'Export failed', 'error');
		} finally {
			exporting = false;
		}
	}

	function downloadExport() {
		if (!exportResult) return;
		const json = JSON.stringify(exportResult, null, 2);
		const filename = `export_${new Date().toISOString().slice(0, 10)}.json`;
		const blob = new Blob([json], { type: 'application/json' });
		const url = URL.createObjectURL(blob);

		try {
			const a = document.createElement('a');
			a.href = url;
			a.download = filename;
			a.rel = 'noopener';
			document.body.appendChild(a);
			a.click();
			document.body.removeChild(a);
			addToast('Download started');
		} catch {
			const opened = window.open(url, '_blank', 'noopener,noreferrer');
			if (opened) {
				addToast('Opened in new tab — use Save As if download is blocked');
			} else {
				copyExportJson(json);
			}
		} finally {
			setTimeout(() => URL.revokeObjectURL(url), 60_000);
		}
	}

	async function copyExportJson(json?: string) {
		const text = json ?? (exportResult ? JSON.stringify(exportResult, null, 2) : '');
		if (!text) return;
		try {
			await navigator.clipboard.writeText(text);
			addToast('Copied export JSON to clipboard');
		} catch {
			addToast('Could not copy — try again or use Download', 'error');
		}
	}

	// ── Entity import ──

	function readFile(file: File) {
		importFileName = file.name;
		const reader = new FileReader();
		reader.onload = (e) => {
			importText = (e.target?.result as string) || '';
			parseImportPreview();
		};
		reader.readAsText(file);
	}

	function parseImportPreview() {
		importPreview = null;
		importResult = null;
		if (!importText.trim()) return;
		try {
			const parsed = JSON.parse(importText);
			let entities: ImportRecord[] = [];
			let codexes: ImportRecord[] = [];
			if (Array.isArray(parsed)) entities = parsed;
			else if (parsed.entities) {
				entities = parsed.entities || [];
				codexes = parsed.codexes || [];
			} else entities = [parsed];
			const typeCounts: Record<string, number> = {};
			for (const ent of entities) {
				const t = String(ent._type || 'unknown');
				typeCounts[t] = (typeCounts[t] || 0) + 1;
			}
			if (isCitizenCensusFormat(entities)) {
				importPreview = {
					valid: false,
					citizenFormat: true,
					error: 'This JSON is citizen census format (id, name, email). Use the Citizen Census tab — entity import requires _type and _id on each record.',
					totalEntities: entities.length,
					totalCodexes: codexes.length,
					typeCounts,
					entities,
					codexes,
				};
				return;
			}
			importPreview = { valid: true, totalEntities: entities.length, totalCodexes: codexes.length, typeCounts, entities, codexes };
		} catch (e: any) {
			importPreview = { valid: false, error: e.message, totalEntities: 0, totalCodexes: 0, typeCounts: {}, entities: [], codexes: [] };
		}
	}

	/** This realm imports members only: User records become members with user_import, skipping known ones. */
	async function executeEntityImport() {
		if (!importPreview?.valid) return;
		importing = true;
		importResult = null;
		try {
			const records = [...importPreview.entities, ...importPreview.codexes];
			const users = importPreview.entities.filter((r) => r._type === 'User');
			const known = new Set((await pages('user_list', {}, 'users')).map((u) => u.id));
			const fresh = users.filter((u) => !known.has(String(u.id)));
			const errors: string[] = [];
			if (records.length > users.length) {
				errors.push(`${records.length - users.length} records are not User records: importing them is not supported by this realm version`);
			}
			if (users.length > fresh.length) errors.push(`${users.length - fresh.length} users are already members`);
			let added = 0;
			for (let i = 0; i < fresh.length; i += USER_BATCH) {
				const batch = fresh.slice(i, i + USER_BATCH).map((u) => ({ user: String(u.id), nickname: String(u.nickname ?? '') }));
				const res = await call('user_import', { users: batch }, false);
				if (res.requires_vote) errors.push(`Proposal ${res.proposal} created — a vote is required to add ${batch.length} members`);
				else added += res.added;
			}
			importResult = {
				success: true,
				data: { total_records: records.length, successful: added, failed: records.length - added, errors },
			};
			addToast(`Imported ${added} of ${records.length} records`);
		} catch (e: any) {
			importResult = { success: false, error: e.message };
			addToast(e?.message || 'Import failed', 'error');
		} finally {
			importing = false;
		}
	}

	// ── Citizen census ──

	function readCitizenFile(file: File) {
		const reader = new FileReader();
		reader.onload = (e) => {
			citizenJson = (e.target?.result as string) || '';
		};
		reader.readAsText(file);
	}

	/** Claims of the invites minted for the letters in this browser's saved job: codes are never shown again. */
	async function loadCensus() {
		const job = letterJob ?? savedLetterJob;
		const minted = Object.values(job?.minted ?? {}).filter((l) => l.invite);
		if (!job || !minted.length) return;
		pendingLoading = true;
		try {
			const invites = new Map((await pages('invite_list', {}, 'invites', false)).map((i) => [i.id, i]));
			const now = Date.now() / 1000;
			const pending = minted.filter((l) => {
				const i = invites.get(l.invite);
				return i && !i.revoked && i.uses < i.max_uses && (!i.expires_at || now < i.expires_at);
			});
			citizenStatus = {
				total: minted.length,
				claimed: minted.filter((l) => (invites.get(l.invite)?.uses ?? 0) > 0).length,
				pending: pending.length,
			};
			pendingInvites = pending.slice(0, 50).map((l) => ({
				id: l.id,
				name: l.name,
				quarter: String(job.rows.find((r) => r.id === l.id)?.raw.quarter ?? ''),
				url: l.code ? letterJoinUrlFromWindow(l.code) : '',
			}));
			pendingTotal = pending.length;
		} catch (e: any) {
			addToast(e?.message || 'Failed to load invites', 'error');
		} finally {
			pendingLoading = false;
		}
	}

	async function copyText(text: string) {
		try {
			await navigator.clipboard.writeText(text);
			addToast('Copied to clipboard');
		} catch {
			addToast('Could not copy', 'error');
		}
	}

	/** Who is signed in now (ctx.principal): the saved letters are theirs only. */
	let signedIn = $state('');

	/** The job this browser saved, if the one signed in started it; another's, or one saved before jobs named who started
	 *  them, is cleared, so that whoever uses the browser next reads no names, addresses or codes. */
	async function ownSavedJob(): Promise<LetterJobState | null> {
		if (!signedIn) return null; // nobody signed in yet: neither read nor clear what an owner may come back to
		const stored = await loadLetterJob();
		const own = ownJob(stored, signedIn);
		if (stored && !own) await clearLetterJob();
		return own;
	}

	async function refreshSavedLetterJob() {
		try {
			savedLetterJob = await ownSavedJob();
			if (savedLetterJob?.settings) letterSettings = { ...savedLetterJob.settings };
		} catch {
			savedLetterJob = null;
		}
	}

	/** The realm's name, logo and colour, and whether it is a demo. It throws when the realm cannot say: a demo's letter must say so. */
	async function prepareLetterBranding() {
		const { realm } = await call('realm_info');
		demoRealm = isDemoRealm(realm);
		const logo = await loadLogoBytes(realm.logo_url || '/custom/logo.png');
		letterBranding = {
			realmName: realm.name,
			logoBytes: logo?.bytes ?? null,
			logoMime: logo?.mime,
			accent: accentOf(realm.primary_color),
		};
	}

	function parseLetterSource(): { rows: ReturnType<typeof parseCitizenRows>['rows']; fingerprint: string } | null {
		let records: unknown;
		try {
			records = JSON.parse(citizenJson);
		} catch {
			addToast('Invalid JSON — expected an array of citizen records', 'error');
			return null;
		}
		if (!Array.isArray(records)) {
			addToast('Expected a JSON array of citizen records', 'error');
			return null;
		}
		const parsed = parseCitizenRows(records);
		letterRowErrors = parsed.errors;
		if (!parsed.rows.length) {
			addToast('No rows with a postal address — letters are for the post', 'error');
			return null;
		}
		return { rows: parsed.rows, fingerprint: fingerprintJson(citizenJson) };
	}

	function settingsAreUsable(): boolean {
		const error = letterSettingsError(letterSettings);
		if (error) addToast(error, 'error');
		return !error;
	}

	/** The address the letters' links point to, from the realm's portal_url or this page's own location. */
	const joinPreview = letterJoinPreview();

	/** Whether the admin confirms the address the letters' links and QR codes point to, before any code is made. */
	async function joinAddressConfirmed(): Promise<boolean> {
		const body = `Each letter's link and QR code will point to ${joinPreview}, with the letter's own one-use code. Generate the letters?`;
		if (typeof ctx.openModal !== 'function') return globalThis.confirm?.(body) ?? false;
		try {
			const { actionId } = await ctx.openModal({
				title: 'Generate registration letters',
				body,
				actions: [
					{ id: 'cancel', label: 'Cancel', tone: 'secondary' },
					{ id: 'generate', label: 'Generate', tone: 'primary' },
				],
			});
			return actionId === 'generate';
		} catch {
			return false;
		}
	}

	async function startLetterJob() {
		if (!settingsAreUsable()) return;
		const source = parseLetterSource();
		if (!source) return;
		if (!(await joinAddressConfirmed())) return;
		const job = emptyJob(source.rows, source.fingerprint, { ...letterSettings }, signedIn);
		job.minted = keptLetters(job.rows, letterJob ?? savedLetterJob);
		await runLetterJob(job);
	}

	async function resumeLetterJob(existing?: LetterJobState | null) {
		if (!settingsAreUsable()) return;
		const job = existing ?? (await ownSavedJob());
		if (!job?.rows?.length) {
			addToast('Nothing to resume — generate letters from the JSON first', 'error');
			return;
		}
		if (!(await joinAddressConfirmed())) return;
		if (citizenJson.trim()) {
			const source = parseLetterSource();
			if (source && source.fingerprint !== job.jsonFingerprint) {
				addToast('The JSON changed since these letters were started. Generate again to use it: codes that still work are kept.', 'error');
			}
		}
		job.paused = false;
		job.settings = { ...letterSettings };
		await runLetterJob(job);
	}

	function pauseLetterJob() {
		if (letterJob) letterJob.paused = true;
	}

	/** The letter's code for ``row``: whoever joins with it is verified. It is returned only now, so the job keeps it. */
	async function mintLetter(row: CitizenRow, settings: LetterSettings, replace = false): Promise<MintedLetter> {
		const issued = new Date();
		const expires_at = Math.floor(letterExpiry(settings.days, issued).getTime() / 1000);
		const { invite } = await call('identity_invite_create', { record: row.id, expires_at, replace }, false);
		return {
			id: row.id,
			name: row.name,
			address: row.address,
			code: invite.code,
			invite: invite.id,
			join_path: '',
			issued_at: Math.floor(issued.getTime() / 1000),
			expires_at: invite.expires_at,
		};
	}

	/** The PDF of ``letter``, in the language and with the signature of ``settings``. */
	async function printLetter(letter: MintedLetter, settings: LetterSettings) {
		const text = letterText(settings.language, {
			realm: letterBranding.realmName,
			name: letter.name || letter.id,
			office: settings.office.trim(),
			contact: settings.contact.trim(),
			issuedAt: new Date(letter.issued_at * 1000),
			expiresAt: new Date(letter.expires_at * 1000),
			demo: demoRealm,
		});
		const printable = { ...letter, text, join_url: letterJoinUrlFromWindow(letter.code) };
		return renderLetterPdfInWorker(printable, letterBranding, ownFile(ctx, 'pdf-lib.min.js'));
	}

	function censusRow(id: string): CitizenRow | undefined {
		return (letterJob ?? savedLetterJob)?.rows.find((r) => r.id === id);
	}

	/** A new letter for one person of the loaded census; the realm cancels the one before. */
	async function remakeLetter(id: string) {
		const job = letterJob ?? savedLetterJob;
		const row = censusRow(id);
		if (!job || !row || !settingsAreUsable()) return;
		await prepareLetterBranding();
		const letter = await mintLetter(row, letterSettings, true);
		job.minted[id] = letter;
		await keepJob(job);
		downloadLetterPdf(letter, await printLetter(letter, letterSettings));
		await loadCensus();
	}

	// What the browser keeps: no code of a letter already downloaded, and of a finished job only the census (storedJob).
	// A run still going when its owner signs out keeps nothing more.
	const keepJob = (job: LetterJobState) =>
		job.owner && job.owner === signedIn ? saveLetterJob(storedJob($state.snapshot(job) as LetterJobState)) : Promise.resolve();

	async function runLetterJob(started: LetterJobState) {
		letterJob = started;
		const job = letterJob; // the job on screen: its progress shows, and Pause reaches it
		await keepJob(job);
		letterRunning = true;
		letterError = null;
		try {
			await prepareLetterBranding();
			while (job.cursor < job.rows.length) {
				if (job.paused) break;
				const row = job.rows[job.cursor];
				if (!row) {
					job.cursor += 1;
					continue;
				}
				let letter: MintedLetter | undefined = job.minted[row.id];
				if (!stillWorks(letter)) {
					letter = undefined;
					const working = Object.keys(job.minted).filter((id) => stillWorks(job.minted[id]));
					const batch = nextMintBatch(job.rows, working, job.cursor);
					if (!batch.length) {
						job.cursor += 1;
						continue;
					}
					const minted = await Promise.allSettled(batch.map((r) => mintLetter(r, job.settings)));
					minted.forEach((m, i) => {
						if (m.status === 'fulfilled') job.minted[m.value.id] = m.value;
						else letterRowErrors = [...letterRowErrors, { index: job.rows.indexOf(batch[i]), id: batch[i].id, error: String(m.reason?.message ?? m.reason) }];
					});
					await keepJob(job);
					letter = job.minted[row.id];
				}
				if (!letter) {
					letterRowErrors = [
						...letterRowErrors,
						{ index: job.cursor, error: `No code for ${row.id}` },
					];
					job.cursor += 1;
					await keepJob(job);
					continue;
				}
				try {
					const bytes = await printLetter(letter, job.settings);
					if (job.paused) break;
					downloadLetterPdf(letter, bytes);
					if (!job.downloaded.includes(row.id)) job.downloaded.push(row.id);
					await new Promise((next) => setTimeout(next, DOWNLOAD_GAP_MS));
				} catch (e: any) {
					if (e?.message !== TOO_LONG) throw e; // anything else would fail for every letter
					letterRowErrors = [...letterRowErrors, { index: job.cursor, id: row.id, error: TOO_LONG }];
				}
				job.cursor += 1;
				await keepJob(job);
			}
			if (!job.paused && job.cursor >= job.rows.length) {
				job.doneAt = Date.now();
				await keepJob(job);
				addToast(`Downloaded ${job.downloaded.length} registration letters`);
				await loadCensus();
			}
		} catch (e: any) {
			letterError = e?.message || 'Letter generate failed';
			addToast(letterError, 'error');
		} finally {
			letterRunning = false;
			await refreshSavedLetterJob();
		}
	}

	const letterDone = $derived(letterJob ? letterJob.cursor : 0);
	const letterTotal = $derived(letterJob?.rows.length ?? 0);
	const letterPercent = $derived(
		letterTotal > 0 ? Math.round((letterDone / letterTotal) * 100) : 0,
	);
	const letterEta = $derived(
		letterJob ? formatEta(etaSeconds(letterDone, letterTotal, letterJob.startedAt)) : '',
	);

	const TABS: { id: TabId; label: string }[] = [
		{ id: 'import', label: 'Entity Import' },
		{ id: 'export', label: 'Entity Export' },
		{ id: 'citizens', label: 'Citizen Census' },
	];

	const claimPercent = $derived(
		citizenStatus?.total > 0
			? Math.round((citizenStatus.claimed / citizenStatus.total) * 100)
			: 0
	);

	$effect(() => {
		// The saved letters follow who is signed in: signing out, or another person signing in, stops a run and clears
		// them here (ownSavedJob).
		const unsubscribe = ctx.principal?.subscribe?.((p: string) =>
			untrack(() => {
				const was = signedIn;
				signedIn = String(p || '');
				if (was !== signedIn && was) {
					if (letterJob) letterJob.paused = true;
					letterJob = null;
					savedLetterJob = null;
					if (!signedIn) void clearLetterJob(); // signed out: the next person at this browser reads none of it
				}
				refreshSavedLetterJob().then(loadCensus);
			}),
		);
		if (!unsubscribe) untrack(() => refreshSavedLetterJob().then(loadCensus));
		prepareLetterBranding().catch(() => {}); // the name in the form's example; a batch reads it again and says why not
		return () => unsubscribe?.();
	});
</script>

<div class="w-full py-4 sm:py-6">
	<h1 class="text-2xl font-bold text-gray-900 mb-1">Import & Export</h1>
	<p class="text-sm text-gray-500 mb-6">{extensionDescription}</p>

	<div class="flex gap-1 mb-6 border-b border-gray-200">
		{#each TABS as tab}
			<button
				onclick={() => activeTab = tab.id}
				class={cn(
					'px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors',
					activeTab === tab.id ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'
				)}
			>{tab.label}</button>
		{/each}
	</div>

	{#if activeTab === 'export'}
		<div class="bg-white shadow-sm rounded-lg p-6">
			<p class="text-gray-600 text-sm mb-4">Export entities as JSON. Codexes are included in a separate list.</p>
			{#if entityTypes.length > 0}
				<select bind:value={selectedType} class="mb-4 px-3 py-2 border border-gray-300 rounded-lg text-sm">
					{#each entityTypes as t}
						<option value={t}>{entityIcons[t] || '📊'} {t}</option>
					{/each}
				</select>
			{/if}
			<div class="flex gap-3 mb-4">
				<button onclick={() => exportEntities(false)} disabled={exporting} class="px-4 py-2 bg-blue-600 text-white rounded-lg disabled:opacity-50">{exporting ? 'Exporting…' : `Export ${selectedType}`}</button>
				<button onclick={() => exportEntities(true)} disabled={exporting} class="px-4 py-2 bg-gray-700 text-white rounded-lg disabled:opacity-50">Export All</button>
			</div>
			{#if exportResult}
				<div class="border rounded-lg p-4">
					<p class="text-sm mb-2"><strong>{exportResult.total_entities}</strong> entities, <strong>{exportResult.total_codexes ?? 0}</strong> codexes</p>
					<button onclick={downloadExport} class="px-4 py-2 bg-green-600 text-white text-sm rounded-lg">Download JSON</button>
					<button onclick={() => copyExportJson()} class="px-4 py-2 border border-gray-300 text-sm rounded-lg hover:bg-gray-50">Copy JSON</button>
				</div>
			{/if}
		</div>

	{:else if activeTab === 'import'}
		<div class="bg-white shadow-sm rounded-lg p-6">
			<p class="text-gray-600 text-sm mb-4">Import members from entity JSON: its User records are added as members, in batches of {USER_BATCH}.</p>
			<div class="flex gap-2 mb-4">
				<button onclick={() => importMode = 'file'} class={cn('px-3 py-1.5 text-sm rounded-lg', importMode === 'file' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100')}>Upload File</button>
				<button onclick={() => importMode = 'editor'} class={cn('px-3 py-1.5 text-sm rounded-lg', importMode === 'editor' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100')}>JSON Editor</button>
			</div>
			{#if importMode === 'file'}
				<!-- svelte-ignore a11y_no_static_element_interactions -->
				<div
					ondrop={(e) => { e.preventDefault(); dragOver = false; const f = e.dataTransfer?.files?.[0]; if (f) readFile(f); }}
					ondragover={(e) => { e.preventDefault(); dragOver = true; }}
					ondragleave={() => dragOver = false}
					onclick={() => fileInput?.click()}
					onkeydown={(e) => e.key === 'Enter' && fileInput?.click()}
					role="button"
					tabindex="0"
					class={cn('border-2 border-dashed rounded-lg p-8 text-center cursor-pointer', dragOver ? 'border-blue-500 bg-blue-50' : 'border-gray-300')}
				>
					<input bind:this={fileInput} type="file" accept=".json" class="hidden" onchange={(e) => { const f = (e.target as HTMLInputElement).files?.[0]; if (f) readFile(f); }} />
					{importFileName || 'Drop JSON file or click to browse'}
				</div>
			{:else}
				<textarea bind:value={importText} oninput={parseImportPreview} class="w-full h-48 p-3 border rounded-lg font-mono text-sm" placeholder={entityImportPlaceholder}></textarea>
			{/if}
			{#if importPreview?.valid}
				<div class="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
					<p class="text-sm text-green-800 mb-2">{importPreview.totalEntities} entities, {importPreview.totalCodexes} codexes</p>
					<button onclick={executeEntityImport} disabled={importing} class="px-4 py-2 bg-green-600 text-white rounded-lg disabled:opacity-50">{importing ? 'Importing…' : 'Confirm Import'}</button>
				</div>
			{:else if importPreview && !importPreview.valid}
				<div class="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
					<p class="text-sm text-red-800">{importPreview.error}</p>
					{#if importPreview.citizenFormat}
						<button
							type="button"
							onclick={() => activeTab = 'citizens'}
							class="mt-3 px-4 py-2 bg-blue-600 text-white text-sm rounded-lg"
						>Switch to Citizen Census</button>
					{/if}
				</div>
			{/if}
			{#if importResult?.success}
				<p class="mt-4 text-sm text-green-700">Done: {importResult.data?.successful} ok, {importResult.data?.failed} failed</p>
			{/if}
		</div>

	{:else if activeTab === 'citizens'}
		<div class="bg-white shadow-sm rounded-lg p-6 space-y-6">
			{#if citizenStatus?.total > 0}
				<div class="p-4 bg-gray-50 rounded-lg">
					<p class="text-sm font-medium">Census progress <span class="font-normal text-gray-400">(letters generated in this browser)</span></p>
					<p class="text-2xl font-bold">{citizenStatus.claimed} <span class="text-sm font-normal text-gray-400">/ {citizenStatus.total} claimed ({claimPercent}%)</span></p>
					<p class="text-xs text-gray-500">{citizenStatus.pending} pending</p>
				</div>
			{/if}
			<div>
				<h2 class="text-lg font-semibold mb-2">Import citizens</h2>
				<p class="text-sm text-gray-500 mb-2">
					JSON array. Include a postal
					<code class="bg-gray-100 px-1 rounded">address</code> on each row.
					Registration codes are for printed letters, not email.
				</p>
				<div class="flex gap-2 mb-2">
					<button
						type="button"
						onclick={() => citizenFileInput?.click()}
						class="px-3 py-1.5 text-sm border border-gray-300 rounded-lg hover:bg-gray-50"
					>Upload JSON file</button>
					<input
						bind:this={citizenFileInput}
						type="file"
						accept=".json"
						class="hidden"
						onchange={(e) => { const f = (e.target as HTMLInputElement).files?.[0]; if (f) readCitizenFile(f); }}
					/>
				</div>
				<textarea bind:value={citizenJson} class="w-full h-40 p-3 border rounded-lg font-mono text-sm" placeholder={citizenImportPlaceholder}></textarea>
				<button disabled class="mt-3 px-4 py-2 bg-blue-600 text-white rounded-lg disabled:opacity-50">Import Citizens</button>
				<p class="text-xs text-amber-700 mt-2">
					Citizens are imported together with their letters: an invite code is shown only when it is
					created, so codes are made when you generate the letters below.
				</p>
			</div>
			<div class="border-t border-gray-100 pt-6">
				<h2 class="text-lg font-semibold mb-2">Registration letters</h2>
				<p class="text-sm text-gray-500 mb-3">
					Generate one printable PDF per citizen from the JSON above. Each letter has the person's
					address, a one-use code and a QR code to the join page. Whoever joins with the code is
					verified as that person, so you vouch for them: it takes the right to review identities.
					Codes are made in batches of {LETTER_BATCH} and each PDF is downloaded as its own file.
					You can pause and resume: a person who already has a working code keeps it.
				</p>
				<p class="text-sm text-gray-500 mb-3" data-testid="letter-join-address">
					The letters' links and QR codes point to <code class="break-all">{joinPreview}</code>.
				</p>
				<p class="text-sm text-gray-500 mb-3">
					This browser keeps the names, addresses and codes until you clear the saved progress. The realm
					gets only the person's id in your census, and keeps a fingerprint of it.
				</p>
				<LetterSettingsForm bind:settings={letterSettings} realmName={letterBranding.realmName || 'the realm'} disabled={letterRunning} />
				<div class="flex flex-wrap gap-2">
					<button
						type="button"
						onclick={startLetterJob}
						disabled={letterRunning || !citizenJson.trim()}
						class="px-4 py-2 bg-blue-600 text-white text-sm rounded-lg disabled:opacity-50"
					>{letterRunning && !letterJob?.paused ? 'Generating…' : 'Generate / download letters'}</button>
					{#if letterRunning}
						<button
							type="button"
							onclick={pauseLetterJob}
							class="px-4 py-2 border border-gray-300 text-sm rounded-lg hover:bg-gray-50"
						>Pause</button>
					{:else if (letterJob && letterJob.cursor < letterJob.rows.length) || (savedLetterJob && !savedLetterJob.doneAt && savedLetterJob.cursor < (savedLetterJob.rows?.length ?? 0))}
						<button
							type="button"
							onclick={() => resumeLetterJob(letterJob ?? savedLetterJob)}
							class="px-4 py-2 border border-gray-300 text-sm rounded-lg hover:bg-gray-50"
						>Resume</button>
					{/if}
					{#if savedLetterJob && !letterRunning}
						<button
							type="button"
							onclick={async () => { await clearLetterJob(); letterJob = null; savedLetterJob = null; }}
							class="px-4 py-2 text-sm text-gray-500 hover:text-gray-800"
						>Clear saved progress</button>
					{/if}
				</div>
				{#if letterJob && letterTotal > 0}
					<div class="mt-4">
						<div class="flex justify-between text-xs text-gray-600 mb-1">
							<span>
								{letterDone} / {letterTotal} letters
								{#if letterJob.paused} · paused{/if}
							</span>
							<span>{letterPercent}% · ETA {letterEta}</span>
						</div>
						<div class="h-2 bg-gray-200 rounded-full overflow-hidden">
							<div class="h-full bg-gray-900 transition-all" style:width="{letterPercent}%"></div>
						</div>
						<p class="text-xs text-gray-400 mt-2">
							{Object.keys(letterJob.minted).length} codes on file · {letterJob.downloaded.length} downloaded
						</p>
					</div>
				{/if}
				{#if letterError}
					<p class="mt-2 text-sm text-red-700">{letterError}</p>
				{/if}
				{#if letterRowErrors.length > 0}
					<ul class="mt-2 text-xs text-red-600 space-y-0.5">
						{#each letterRowErrors.slice(0, 8) as err, idx (idx)}
							<li>Row {err.index}{err.id ? ` (${err.id})` : ''}: {err.error}</li>
						{/each}
					</ul>
				{/if}
			</div>
			<LetterLookup {call} canRemake={(id) => !!censusRow(id)} remake={remakeLetter} notify={addToast} />
			<div>
				<button onclick={() => { showPending = !showPending; if (showPending) loadCensus(); }} class="text-sm text-blue-600 hover:underline">
					{showPending ? 'Hide' : 'Show'} pending invites ({pendingTotal || citizenStatus?.pending || 0})
				</button>
				{#if showPending}
					{#if pendingLoading}
						<p class="text-sm text-gray-500 mt-2">Loading…</p>
					{:else if pendingInvites.length === 0}
						<p class="text-sm text-gray-400 mt-2">No pending invites.</p>
					{:else}
						<ul class="mt-2 divide-y border rounded-lg">
							{#each pendingInvites as row}
								<li class="p-3 flex justify-between items-center text-sm">
									<span>{row.name || row.id} · {row.quarter || '—'}</span>
									{#if row.url}
										<button onclick={() => copyText(row.url)} class="text-blue-600 hover:underline">Copy URL</button>
									{/if}
								</li>
							{/each}
						</ul>
					{/if}
				{/if}
			</div>
		</div>
	{/if}
</div>
