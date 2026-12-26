// What a vote on installing an extension by address shows of it, as text: what it replaces and at which version, where it
// runs, the realm operations it may call and the profiles it is for, and that its frontend files are code that runs in
// every member's page. These tests mount the two parts of the proposal's page that show them.
import { mount, tick, unmount } from 'svelte';
import { afterEach, expect, test } from 'vitest';
import en from '../../frontend/i18n/locales/extensions/voting/en.json';
import InstallFacts from './InstallFacts.svelte';
import PackageInstall from './PackageInstall.svelte';

let target: HTMLElement;
let page: ReturnType<typeof mount> | undefined;

const settle = (ms = 30) => new Promise((resolve) => setTimeout(resolve, ms));
const text = (id: string) => target.querySelector(`[data-testid="${id}"]`)?.textContent?.trim() ?? null;

function place(component: any, props: Record<string, unknown>) {
	target = document.body.appendChild(document.createElement('div'));
	page = mount(component, { target, props });
}

afterEach(() => {
	if (page) unmount(page);
	page = undefined;
	target?.remove();
});

const files = [
	{ path: 'manifest.json', url: 'https://pkg.example/manifest.json', sha256: 'a'.repeat(64), size: 10 },
	{ path: 'frontend/index.js', url: 'https://pkg.example/frontend/index.js', sha256: 'b'.repeat(64), size: 20 },
];

test('an extension shows where it runs, the operations it may call and the profiles it is for', async () => {
	const info = { kind: 'extension', name: 'board', version: '1.0', runtime: 'sandboxed', operations: ['proposal_list', 'transfer\u202E_create'], profiles: ['member'] };
	place(PackageInstall, { files, info, kind: 'extension' });
	await tick();
	const shown = text('package-extension') ?? '';
	expect(shown).toContain("It runs sandboxed: in a frame of its own, apart from the realm's page.");
	expect(shown).toContain('Realm operations it may call (2): proposal_list, transfer\\u{202E}_create.');
	expect(shown).toContain('Profiles it is for: member.');
});

test("an extension of the realm's page, and one whose lists are none the realm installs, say so", async () => {
	place(PackageInstall, { files, info: { kind: 'extension', name: 'board', version: '1.0', runtime: 'page', operations: [], profiles: null }, kind: 'extension' });
	await tick();
	const shown = text('package-extension') ?? '';
	expect(shown).toContain("It runs in the realm's page, with the session of the member who opens it");
	expect(shown).toContain('It declares no realm operations.');
	expect(shown).toContain('Its profiles are not a list of text: the realm does not install it.');
});

test("its frontend files are said to be code that runs in every member's page, in every language", async () => {
	place(PackageInstall, { files, info: null, kind: 'extension' });
	await tick();
	expect(target.textContent).toContain('Its frontend files among them are code that runs in the page of every member who opens it.');
	expect(target.textContent).not.toMatch(/pages and pictures/);
	const locales = import.meta.glob('../../frontend/i18n/locales/extensions/voting/*.json', { eager: true, import: 'default' });
	expect(Object.keys(locales)).toHaveLength(7);
	for (const [name, texts] of Object.entries(locales)) {
		expect((texts as Record<string, string>).package_others, name).not.toMatch(/pictures|imágenes|imatges|Bilder|images|immagini|图片/);
	}
	expect(en.package_others).toMatch(/frontend/);
});

test('an install says what it replaces and at which version, or that it replaces nothing, once the realm is read', async () => {
	const facts = (read: () => Promise<any>) =>
		place(InstallFacts, {
			change: { url: 'https://pkg.example/realms-package.json', checksum: 'sha256:' + 'a'.repeat(64), name: 'hello', version: '2.0' },
			extension: 'hello',
			department: '',
			open: true,
			read,
		});
	facts(async () => ({ ok: true, extensions: [{ id: 'hello', version: '1.4.0' }], next: null }));
	await settle();
	expect(text('install-replaces')).toBe('Replaces hello 1.4.0, which the realm runs now.');
	page && unmount(page);
	target.remove();
	facts(async () => ({ ok: true, extensions: [], next: null }));
	await settle();
	expect(text('install-new')).toBe('Replaces nothing: the realm runs no extension hello now.');
	page && unmount(page);
	target.remove();
	facts(async () => ({ ok: false, error: 'not allowed' }));
	await settle();
	expect([text('install-replaces'), text('install-new')]).toEqual([null, null]); // not read: it says neither
	page && unmount(page);
	page = undefined;
	target.remove();
});
