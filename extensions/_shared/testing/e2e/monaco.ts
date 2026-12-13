import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * The code editor for a page that plays the realm. A realm's website builds and serves its own (`ctx.ui.loadMonaco`);
 * here the files of the `monaco-editor` package, which the tests install, stand in for it.
 */

/** `ctx.ui.loadMonaco`, as the script text of such a page. */
export const LOAD_MONACO = `() => (window.editorLoad ??= new Promise((resolve, reject) => {
    const script = Object.assign(document.createElement('script'), { src: '/monaco/vs/loader.js', onerror: reject });
    script.onload = () => {
      require.config({ paths: { vs: '/monaco/vs' } });
      require(['vs/editor/editor.main'], () => resolve(window.monaco), reject);
    };
    document.head.append(script);
  }))`;

/** The file the page asks for at ``path``, if it is the editor's; ``tests`` is the folder that installed it. */
export function monacoFile(path: string, tests: string): { type: string; body: Buffer } | null {
  if (!path.startsWith('/monaco/')) return null;
  const type = path.endsWith('.css') ? 'text/css' : path.endsWith('.ttf') ? 'font/ttf' : 'text/javascript';
  return { type, body: readFileSync(join(tests, 'node_modules', 'monaco-editor', 'min', path.slice('/monaco/'.length))) };
}
