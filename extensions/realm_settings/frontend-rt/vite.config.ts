import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { resolve } from 'node:path';

export default defineConfig({
	plugins: [svelte({ emitCss: false })],
	// The page tests (*.dom.test.ts) mount the page in jsdom. The other tests run on node:test (npm test).
	resolve: process.env.VITEST ? { conditions: ['browser'] } : undefined,
	test: { environment: 'jsdom', include: ['src/**/*.dom.test.ts'] },
	build: {
		lib: {
			entry: resolve(__dirname, 'src/index.ts'),
			name: 'RealmSettingsExt',
			formats: ['es'],
			fileName: () => 'index.js',
		},
		rollupOptions: {
			output: {
				inlineDynamicImports: true,
			},
		},
		cssCodeSplit: false,
		minify: 'esbuild',
		sourcemap: false,
		target: 'es2020',
		emptyOutDir: true,
	},
});
