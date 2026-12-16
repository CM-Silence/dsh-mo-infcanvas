import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { messages } from '../src/locale.js';
import { checkTerms } from './agreement-doc.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = new URL('../lib/client.js', import.meta.url);
const result = await build({
  absWorkingDir: root, entryPoints: ['src/index.jsx'], bundle: true, platform: 'browser', format: 'cjs',
  target: ['chrome112', 'firefox115', 'safari16.4'], charset: 'utf8', write: false,
  external: ['react', 'react-dom'], loader: { '.css': 'text' }, jsx: 'transform',
  banner: { js: `// Generated from src/ by npm run build. React is supplied by DSH.
window.__ModuleLoader__.load({id: "dsh-mo-infcanvas", factory: (require) => {
const module = { exports: {} };` },
  footer: { js: 'return module.exports;\n}});' }
});
const code = result.outputFiles[0].text;
await checkTerms(process.argv.includes('--check'));
if (process.argv.includes('--check')) {
  if ((await readFile(output, 'utf8')).replaceAll('\r\n', '\n') !== code) throw new Error('Rebuild lib/client.js');
} else await writeFile(output, code);
console.log('Canvas client:', code.length, 'characters,', Object.keys(messages.en).length, 'messages ×', Object.keys(messages).length, 'locales');
