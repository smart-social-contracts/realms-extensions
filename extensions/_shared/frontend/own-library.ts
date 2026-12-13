/**
 * The libraries an extension needs besides its bundle (maps, PDF) are files of its own build, which the realm's website
 * serves next to the bundle. No extension loads code from another site: the website's policy refuses it.
 */

/** The address of ``file`` of the extension's `frontend-rt/dist/`. */
export function ownFile(ctx: { extensionId: string; version: string }, file: string): string {
	return `${window.location.origin}/ext/${ctx.extensionId}/${ctx.version}/frontend/dist/${file}`;
}

const added = new Map<string, Promise<void>>();

/** Add ``element`` to the page once for its ``url``. One that fails is taken out, so that the next call tries again. */
function add(url: string, element: HTMLElement): Promise<void> {
	let done = added.get(url);
	if (!done) {
		done = new Promise<void>((resolve, reject) => {
			element.onload = () => resolve();
			element.onerror = () => {
				element.remove();
				added.delete(url);
				reject(new Error(`Could not load ${url}`));
			};
			document.head.appendChild(element);
		});
		added.set(url, done);
	}
	return done;
}

/** Run the script at ``url`` and return the global ``name`` it sets; another extension may have set it already. */
export async function loadLibrary(url: string, name: string): Promise<any> {
	const page = globalThis as Record<string, any>;
	if (!page[name]) {
		await add(url, Object.assign(document.createElement('script'), { src: url }));
		if (!page[name]) throw new Error(`${url} did not set ${name}`);
	}
	return page[name];
}

export function loadStyles(url: string): Promise<void> {
	return add(url, Object.assign(document.createElement('link'), { rel: 'stylesheet', href: url }));
}
