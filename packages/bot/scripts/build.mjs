// Bundles the bot and its shared code into dist/index.mjs. The libraries stay outside, in node_modules.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { build } from 'esbuild';

const root = join(import.meta.dirname, '..');
const { dependencies } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const libraries = Object.keys(dependencies).filter((name) => !name.startsWith('@adhan/'));

await build({
  entryPoints: [join(root, 'src', 'index.ts')],
  outfile: join(root, 'dist', 'index.mjs'),
  bundle: true,
  platform: 'node',
  target: 'node24',
  format: 'esm',
  external: libraries.flatMap((name) => [name, `${name}/*`]),
});
