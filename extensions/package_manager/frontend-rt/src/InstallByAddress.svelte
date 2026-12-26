<script lang="ts">
	import {
		MAX_ADDRESS,
		MAX_CODE,
		MAX_LIST,
		departmentsOf,
		fetchPinned,
		fetchText,
		hexOf,
		installsByAddress,
		isChecksum,
		isHttps,
		isSafePart,
		packageInfo,
		readPackageList,
		type Call,
		type Kind,
		type PackageInfo,
	} from '../../../_shared/frontend/packages.ts';
	import { visibleText } from '../../../_shared/frontend/visible.ts';

	/**
	 * Installs what is at an https address, by its checksum: an extension, a single-file codex or a layered one, the same way.
	 * The page reads it first, to say what it is and whether it has the marketplace's seal; the realm fetches and checks it
	 * again, so an address the page may not read can still be installed.
	 */
	let {
		read,
		run,
		busy,
		onInstall,
		onClose,
	}: {
		read: Call;
		run: Call;
		busy: boolean;
		onInstall: (kind: Kind, args: Record<string, unknown>, name: string) => void;
		onClose: () => void;
	} = $props();

	let kind = $state<Kind>('extension');
	let url = $state('');
	let checksum = $state('');
	let department = $state('');
	let departments = $state<string[]>([]);
	let codexDepartments = $state(false);
	let supported = $state<boolean | null>(null); // null while the realm has not said
	let checking = $state(false);
	let note = $state<{ tone: 'good' | 'bad' | 'plain'; text: string }[]>([]);
	let info = $state<PackageInfo | null>(null);
	let changeList = $state(false); // what is at the address is a layered codex's change list, which names no package
	// The package's name and version, typed when this page cannot read them: the realm installs a package only by both.
	let typedName = $state('');
	let typedVersion = $state('');

	let address = $derived(url.trim());
	let asksName = $derived(!info && !changeList);
	// Left empty for a codex, the address names a layered codex's change list.
	let named = $derived(
		info
			? { [info.kind]: info.name, version: info.version }
			: changeList || (kind === 'codex' && !typedName.trim() && !typedVersion.trim())
				? {}
				: { [kind]: typedName.trim(), version: typedVersion.trim() },
	);
	// What is typed is one part of a path each, as the realm takes a name and a version; what the manifest gives, the realm judges.
	let namedOk = $derived(!!info || Object.keys(named).length === 0 || (isSafePart(typedName.trim()) && isSafePart(typedVersion.trim())));
	let ready = $derived(isHttps(address) && isChecksum(checksum) && namedOk);
	let mayChoose = $derived(departments.length > 0 && (kind === 'extension' || codexDepartments));

	$effect(() => {
		void installsByAddress(read).then((answer) => (supported = answer));
		void departmentsOf(read).then((all) => (departments = all.filter((d) => !d.is_root).map((d) => d.id)));
		// A codex lets departments decide some of its changes when it has update rules; a realm of an earlier release has none.
		void read('codex_update_rules').then((reply) => (codexDepartments = !!reply?.rules));
	});

	function forget() {
		note = [];
		info = null;
		changeList = false;
	}

	const WHY: Record<string, string> = {
		not_https: 'the address is not https',
		unreachable: 'this page may not read that host, or nothing is there',
		too_large: 'it is too large',
		wrong_bytes: 'its bytes are not the checksum’s',
		not_text: 'it is not text',
	};

	/** What is at the address, its checksum when none was given, and its seal. */
	async function check() {
		checking = true;
		forget();
		const notes: typeof note = [];
		let isPackage = kind === 'extension' ? true : null; // null: a codex's address may name a layered one's change list
		const found = isChecksum(checksum) ? await fetchPinned(address, hexOf(checksum), MAX_LIST) : await fetchText(address, MAX_LIST);
		if (!found.ok) {
			notes.push({ tone: found.reason === 'unreachable' ? 'plain' : 'bad', text: `Not read here: ${WHY[found.reason]}. The realm checks it when it installs.` });
		} else {
			if (!isChecksum(checksum)) {
				checksum = `sha256:${found.sha256}`;
				notes.push({ tone: 'plain', text: 'Checksum filled in from what the address serves now. Compare it with the one its author gives.' });
			}
			const files = readPackageList(found.text, address);
			if (files) {
				isPackage = true;
				const manifest = files.find((file) => file.path === 'manifest.json')!;
				const text = await fetchPinned(manifest.url, manifest.sha256, MAX_CODE);
				info = text.ok ? packageInfo(text.text) : null;
				if (info) {
					kind = info.kind;
					notes.push({
						tone: 'good',
						text: `${info.kind === 'codex' ? 'Codex' : 'Extension'} ${visibleText(info.name)}, version ${visibleText(info.version)}: ${files.length} files.`,
					});
				} else {
					notes.push({
						tone: 'plain',
						text: 'This page cannot read the package’s manifest, so it cannot say what the package is. The realm reads it again when it installs, and may still install it.',
					});
				}
			} else if (found.text.includes('realms-gos/legislation-change')) {
				isPackage = false;
				changeList = true;
				kind = 'codex';
				notes.push({ tone: 'good', text: 'The change list of a layered codex.' });
			} else {
				notes.push({
					tone: 'plain',
					text: 'This page cannot read what is at the address as a package’s list or a layered codex’s change list. The realm reads it again when it installs, and may still install it.',
				});
			}
		}
		if (isChecksum(checksum)) {
			const seal = await run('package_seal', { url: address, checksum: `sha256:${hexOf(checksum)}` });
			if (seal?.ok) {
				const refused = seal.required && isPackage !== false;
				const why = !refused ? '' : isPackage ? ', and this realm requires one' : ', and this realm requires one, except for a layered codex’s change list';
				notes.push(
					// "Sealed" is the realm's own answer, package_seal's `sealed: true`, and nothing else.
					seal.sealed === true
						? { tone: 'good', text: `Sealed: ${visibleText(seal.by)} vouches for this checksum.` }
						: { tone: refused ? 'bad' : 'plain', text: `No seal${why}: ${visibleText(seal.reason)}.` },
				);
			}
		}
		note = notes;
		checking = false;
	}

	function submit(event: Event) {
		event.preventDefault();
		// The name and version read here, or typed: the realm installs no other package, and voters read them in the proposal.
		const by = mayChoose && department ? { department } : {};
		const label = info ? `${info.name} ${info.version}` : Object.keys(named).length ? `${named[kind]} ${named.version}` : '';
		onInstall(kind, { url: address, checksum: `sha256:${hexOf(checksum)}`, ...named, ...by }, visibleText(label));
	}

	const field = 'w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100';
	const label = 'block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1';
	const button =
		'px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 text-sm font-medium rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50';
	const tones = { good: 'text-green-700', bad: 'text-red-700', plain: 'text-gray-600 dark:text-gray-400' };
</script>

<svelte:window onkeydown={(event) => event.key === 'Escape' && !busy && onClose()} />

<div class="fixed inset-0 z-50 flex items-center justify-center p-4">
	<button type="button" aria-label="Close" class="absolute inset-0 bg-black/40" onclick={onClose}></button>
	<form
		onsubmit={submit}
		aria-label="Install from an address"
		class="relative bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-lg max-h-full overflow-y-auto p-6 space-y-4"
	>
		<div>
			<h3 class="text-lg font-semibold text-gray-900 dark:text-gray-100">Install from an address</h3>
			<p class="text-sm text-gray-600 dark:text-gray-400 mt-1">
				An extension or a codex, from any https address. Its checksum fixes exactly what is installed.
			</p>
		</div>
		{#if supported === false}
			<p class="text-sm text-gray-700 dark:text-gray-300" data-testid="address-unsupported">
				This realm must be updated before it can install from an address. Until then, install what the Available tab lists.
			</p>
			<div class="flex justify-end">
				<button type="button" class={button} onclick={onClose}>Close</button>
			</div>
		{:else}
			<div>
				<label class={label} for="install-url">Address</label>
				<input id="install-url" class={field} readonly={checking} bind:value={url} oninput={forget} placeholder="https://…/realms-package.json" required />
			</div>
			<div>
				<label class={label} for="install-checksum">Checksum</label>
				<input id="install-checksum" class="{field} font-mono" readonly={checking} bind:value={checksum} oninput={forget} placeholder="sha256:…" />
			</div>
			{#if asksName}
				<div class="flex flex-wrap gap-4" data-testid="install-named">
					<div class="flex-1 min-w-40">
						<label class={label} for="install-name">Name</label>
						<input id="install-name" class="{field} font-mono" readonly={checking} bind:value={typedName} required={kind === 'extension'} placeholder="the id its manifest gives" />
					</div>
					<div class="flex-1 min-w-32">
						<label class={label} for="install-version">Version</label>
						<input id="install-version" class="{field} font-mono" readonly={checking} bind:value={typedVersion} required={kind === 'extension'} placeholder="1.0.0" />
					</div>
				</div>
				<p class="text-xs text-gray-500">
					This page has not read the package, so give the name and version its manifest gives: the realm installs it only if
					they are the same.{kind === 'codex' ? ' For a layered codex’s change list, leave both empty.' : ''}
				</p>
			{/if}
			<div class="flex flex-wrap gap-4">
				<div class="flex-1 min-w-40">
					<label class={label} for="install-kind">What it is</label>
					<select id="install-kind" class={field} bind:value={kind}>
						<option value="extension">Extension</option>
						<option value="codex">Codex</option>
					</select>
				</div>
				{#if mayChoose}
					<div class="flex-1 min-w-40">
						<label class={label} for="install-department">Who decides</label>
						<select id="install-department" class={field} bind:value={department}>
							<option value="">The whole realm</option>
							{#each departments as id (id)}<option value={id}>{id}</option>{/each}
						</select>
					</div>
				{/if}
			</div>
			{#if address && !isHttps(address)}
				<p class="text-xs text-red-700" data-testid="address-refused">
					An address is https://, in printable ASCII with no space, with no user or password, and at most {MAX_ADDRESS} characters.
				</p>
			{/if}
			{#if department && mayChoose}
				<p class="text-xs text-gray-500">A department decides only what the realm lets it: the realm refuses the install otherwise.</p>
			{/if}
			{#if note.length}
				<ul class="text-sm space-y-1 break-words" data-testid="address-notes">
					{#each note as line (line.text)}<li class={tones[line.tone]}>{line.text}</li>{/each}
				</ul>
			{/if}
			<p class="text-xs text-gray-500">If one person may decide it, it installs at once. Otherwise this files a proposal to vote on.</p>
			<div class="flex flex-wrap justify-end gap-3">
				<button type="button" class={button} onclick={onClose}>Cancel</button>
				<button type="button" class={button} onclick={check} disabled={!isHttps(address) || checking}>{checking ? 'Checking…' : 'Check'}</button>
				<button
					type="submit"
					disabled={!ready || busy}
					class="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-medium rounded-lg"
				>
					{busy ? 'Installing…' : 'Install'}
				</button>
			</div>
		{/if}
	</form>
</div>
