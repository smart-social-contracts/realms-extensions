import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { TOO_LONG, renderLetterPdfInWorker } from './letterPdf.ts';

/** A worker that answers each letter as the render answers a name and address too long for a page. */
class TooLong {
	onmessage: ((event: { data: unknown }) => void) | null = null;
	onerror: ((event: { message: string }) => void) | null = null;
	postMessage(data: { id: number }) {
		queueMicrotask(() => this.onmessage?.({ data: { id: data.id, ok: false, error: TOO_LONG } }));
	}
}

describe('a letter the worker cannot make', () => {
	it("comes back with the worker's reason, so that the run skips that letter, with no code run from text", async () => {
		const g = globalThis as any;
		const before = { fetch: g.fetch, Worker: g.Worker };
		g.fetch = async () => ({ ok: true, status: 200, text: async () => '' });
		g.Worker = TooLong;
		try {
			const letter = { id: 'C-1', name: 'Maria', address: 'A street', code: 'X', join_path: '', issued_at: 1, expires_at: 2, text: {} } as any;
			await assert.rejects(renderLetterPdfInWorker(letter, { realmName: 'Agora' }, 'pdf-lib.min.js'), { message: TOO_LONG });
		} finally {
			g.fetch = before.fetch;
			g.Worker = before.Worker;
		}
	});
});
