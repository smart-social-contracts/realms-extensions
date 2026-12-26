// What an install by address shows a voter is what is there: the address, the name, the version and the department the
// proposal gives, and the code its package holds, each with any character a voter could not see written out as \u{...}.
// These tests mount the two parts of the proposal's page that show them.
import { createHash, webcrypto } from 'node:crypto';
import { mount, tick, unmount } from 'svelte';
import { afterEach, expect, test, vi } from 'vitest';
import InstallFacts from './InstallFacts.svelte';
import PackageInstall from './PackageInstall.svelte';

let target: HTMLElement;
let page: ReturnType<typeof mount> | undefined;

const settle = (ms = 30) => new Promise((resolve) => setTimeout(resolve, ms));

function place(component: any, props: Record<string, unknown>) {
	target = document.body.appendChild(document.createElement('div'));
	page = mount(component, { target, props });
}

afterEach(() => {
	if (page) unmount(page);
	page = undefined;
	target?.remove();
	vi.unstubAllGlobals();
});

test("an install's address, name, version and department show what a voter could not see", async () => {
	place(InstallFacts, {
		change: { url: 'https://pkg.example/\u202Egnp/realms-package.json', checksum: 'sha256:' + 'a'.repeat(64), name: 'he\u200Bllo', version: '1.0\u2066' },
		extension: '',
		department: 'Fin\u202Eance',
		open: false,
		read: async () => null,
	});
	await tick();
	const shown = target.querySelector('[data-testid="install-facts"]')?.textContent ?? '';
	expect(shown).toContain('https://pkg.example/\\u{202E}gnp/realms-package.json');
	expect(shown).toContain('he\\u{200B}llo');
	expect(shown).toContain('1.0\\u{2066}');
	expect(shown).toContain('Fin\\u{202E}ance');
	expect(shown).not.toMatch(/[\u202E\u200B\u2066]/);
});

test('an address shows each character but printable ASCII written out: a letter of another script can look Latin', async () => {
	place(InstallFacts, {
		change: { url: 'https://p\u0430ypal.example/realms-package.json', checksum: 'sha256:' + 'a'.repeat(64), name: 'café', version: '1.0' },
		extension: '',
		department: '',
		open: false,
		read: async () => null,
	});
	await tick();
	const shown = target.querySelector('[data-testid="install-facts"]')?.textContent ?? '';
	expect(shown).toContain('https://p\\u{0430}ypal.example/realms-package.json');
	expect(shown).toContain('café'); // a name is the package's own: only what cannot be seen is written out
});

test("a package's name, version and code show what a voter could not see, its lines kept", async () => {
	const code = 'def allow(user):\n\treturn user == "admin"  # \u202E } \u2066 {\n';
	const sha256 = createHash('sha256').update(code).digest('hex');
	vi.stubGlobal('crypto', webcrypto);
	vi.stubGlobal('fetch', async () => new Response(code));
	place(PackageInstall, {
		files: [
			{ path: 'manifest.json', url: 'https://pkg.example/manifest.json', sha256: 'b'.repeat(64), size: 10 },
			{ path: 'backend/entry.py', url: 'https://pkg.example/backend/entry.py', sha256, size: code.length },
		],
		info: { kind: 'extension', name: 'he\u202Ello', version: '2.0' },
		kind: 'extension',
	});
	await tick();
	expect(target.querySelector('[data-testid="package-what"]')?.textContent).toContain('he\\u{202E}llo');
	const show = [...target.querySelectorAll('button')];
	show[1].click(); // backend/entry.py
	await settle();
	await tick();
	const text = target.querySelector('[data-testid="package-text"]')?.textContent ?? '';
	expect(text).toBe('def allow(user):\n\treturn user == "admin"  # \\u{202E} } \\u{2066} {\n');
});
