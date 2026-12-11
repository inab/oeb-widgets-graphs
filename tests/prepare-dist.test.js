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
  const sourceReadme = await readFile(join(root, 'README.md'), 'utf8');
  const pkg = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
  const images = [...sourceReadme.matchAll(/src="\.\/public\/([^"]+)"/g)];
  assert.ok(images.length > 0);
  for (const [, image] of images) {
    assert.ok(readme.includes(`src="https://cdn.jsdelivr.net/npm/${pkg.name}@${pkg.version}/${image}"`), image);
  }
  assert.doesNotMatch(readme, /src="\.\/(?:public\/)?[^"]+\.gif"/);

  await writeFile(join(root, 'README.md'), '# Missing development section\n');
  assert.throws(() => execFileSync(process.execPath, [join(root, 'scripts/prepare-dist.cjs')], { stdio: 'pipe' }));
});

test('packs the prepared distribution and rejects packing the repository root', async t => {
  const root = await mkdtemp(join(tmpdir(), 'oeb-pack-test-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, 'scripts'));
  await mkdir(join(root, 'dist'));
  for (const file of ['package.json', 'README.md', 'LICENSE', 'scripts/prepare-dist.cjs', 'scripts/reject-root-package.cjs']) {
    await copyFile(fileURLToPath(new URL(`../${file}`, import.meta.url)), join(root, file));
  }
  for (const file of ['oeb-widgets-graphs.es.js', 'oeb-widgets-graphs.umd.js', 'chunk.js']) {
    await writeFile(join(root, 'dist', file), '// build output\n');
  }
  execFileSync(process.execPath, [join(root, 'scripts/prepare-dist.cjs')]);

  for (const command of ['pack', 'publish']) {
    assert.throws(
      () => execFileSync('npm', [command, '--dry-run'], { cwd: root, stdio: 'pipe' }),
      error => /Do not pack or publish the repository root/.test(error.stderr.toString())
    );
  }
  const output = JSON.parse(execFileSync('npm', ['pack', './dist', '--dry-run', '--json'], { cwd: root, encoding: 'utf8' }));
  const pack = Array.isArray(output) ? output[0] : Object.values(output)[0];
  const files = pack.files.map(file => file.path);
  const manifest = JSON.parse(await readFile(join(root, 'dist/package.json'), 'utf8'));
  for (const entry of [manifest.main, manifest.module, manifest.exports['.'].import, manifest.exports['.'].require, 'chunk.js']) {
    assert.ok(files.includes(entry.replace(/^\.\//, '')), entry);
  }
  assert.doesNotMatch(await readFile(join(root, 'dist/README.md'), 'utf8'), /^## Development$/m);
});
