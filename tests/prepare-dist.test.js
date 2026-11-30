import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

test('preserves package metadata in the distributable manifest', async t => {
  const root = await mkdtemp(join(tmpdir(), 'oeb-dist-test-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, 'scripts'));
  await mkdir(join(root, 'dist'));
  const source = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
  await writeFile(join(root, 'package.json'), JSON.stringify(source));
  await copyFile(fileURLToPath(new URL('../scripts/prepare-dist.cjs', import.meta.url)), join(root, 'scripts/prepare-dist.cjs'));
  execFileSync(process.execPath, [join(root, 'scripts/prepare-dist.cjs')]);
  const dist = JSON.parse(await readFile(join(root, 'dist/package.json'), 'utf8'));

  for (const field of ['name', 'version', 'description', 'keywords', 'repository', 'homepage', 'bugs', 'author', 'license']) {
    assert.deepEqual(dist[field], source[field], field);
  }
  assert.equal(dist.exports['.'].import, './oeb-widgets-graphs.es.js');
  assert.equal(dist.exports['.'].require, './oeb-widgets-graphs.umd.js');
});

test('omits development instructions and their contents link from the package README', async t => {
  const root = await mkdtemp(join(tmpdir(), 'oeb-dist-test-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, 'scripts'));
  await mkdir(join(root, 'dist'));
  await copyFile(fileURLToPath(new URL('../package.json', import.meta.url)), join(root, 'package.json'));
  await copyFile(fileURLToPath(new URL('../README.md', import.meta.url)), join(root, 'README.md'));
  await copyFile(fileURLToPath(new URL('../scripts/prepare-dist.cjs', import.meta.url)), join(root, 'scripts/prepare-dist.cjs'));
  execFileSync(process.execPath, [join(root, 'scripts/prepare-dist.cjs')]);
  const readme = await readFile(join(root, 'dist/README.md'), 'utf8');

  assert.doesNotMatch(readme, /^## Development$/m);
  assert.doesNotMatch(readme, /\[Development\]\(#development\)/);
  assert.doesNotMatch(readme, /nvm install|npm ci|npm run dev/);
  assert.match(readme, /^## Usage$/m);
  assert.match(readme, /npm install @inb\/oeb-widgets-graphs/);
  assert.match(readme, /src="\.\/scatterplot-preview\.gif"/);

  await writeFile(join(root, 'README.md'), '# Missing development section\n');
  assert.throws(() => execFileSync(process.execPath, [join(root, 'scripts/prepare-dist.cjs')], { stdio: 'pipe' }));
});
