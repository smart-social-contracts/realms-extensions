import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';

// The tests (*.dom.test.ts) mount the page in jsdom. The address is not a local one, whose registry has no https.
export default defineConfig({
	plugins: [svelte({ emitCss: false })],
	resolve: { conditions: ['browser'] },
	test: {
		environment: 'jsdom',
		environmentOptions: { jsdom: { url: 'https://realm.example/' } },
		include: ['src/**/*.dom.test.ts'],
	},
});
