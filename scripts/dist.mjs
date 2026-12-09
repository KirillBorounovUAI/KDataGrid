import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { archive, distributionUrl } from './installation.mjs';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const names = ['kdatagrid-core', 'kdatagrid-react'];
const manifests = names.map(name => `packages/${name}/package.json`);
const json = file => JSON.parse(readFileSync(file, 'utf8'));
const root = json('package.json');
const [core, react] = manifests.map(json);
const lock = json('package-lock.json');
const previous = root.version;
const version = process.argv[2] ?? previous;
const valid = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

if (process.argv.length > 3 || !valid.test(version) || !valid.test(previous) ||
    version.split('.').some(n => !Number.isSafeInteger(Number(n)))) {
  throw new Error('Usá npm run dist o npm run dist -- X.Y.Z con tres enteros sin ceros iniciales.');
}
const firstDifference = version.split('.').findIndex((n, i) => n !== previous.split('.')[i]);
if (firstDifference >= 0 && Number(version.split('.')[firstDifference]) < Number(previous.split('.')[firstDifference])) {
  throw new Error(`La versión debe ser igual o posterior a ${previous}.`);
}
if (core.name !== names[0] || react.name !== names[1] || core.version !== previous || react.version !== previous) {
  throw new Error('La raíz y las dos bibliotecas deben partir de la misma versión.');
}

function versionedReadme(file) {
  return readFileSync(file, 'utf8')
    .replace(/(kdatagrid-(?:core|react)@)\d+\.\d+\.\d+/g, (_, name) => name + version)
    .replace(/(\/KDataGrid\/(?:tree\/|blob\/)?v)\d+\.\d+\.\d+(?=[/#])/g, (_, base) => base + version);
}

const readme = versionedReadme('README.md').replace(
  /https:\/\/raw\.githubusercontent\.com\/[^/\s]+\/[^/\s]+\/v\d+\.\d+\.\d+\/dist\/(?=kdatagrid-(?:core|react)-)/g,
  distributionUrl(version),
).replace(
  /kdatagrid-(core|react)-\d+\.\d+\.\d+\.tgz/g,
  (_, area) => archive(`kdatagrid-${area}`, version),
);
for (const name of names) {
  if (!readme.includes(`(dist/${archive(name, version)}?raw=1)`)) throw new Error(`Falta la descarga de ${name} en README.md.`);
}

root.version = core.version = react.version = lock.version = lock.packages[''].version = version;
react.dependencies[core.name] = version;
lock.packages[''].license = root.license;
for (const pkg of [core, react]) {
  if (pkg.private || pkg.license !== root.license) throw new Error(`Revisá la publicación y la licencia de ${pkg.name}.`);
  const entry = lock.packages[`packages/${pkg.name}`];
  entry.version = version;
  entry.license = pkg.license;
}
lock.packages[`packages/${react.name}`].dependencies[core.name] = version;

const stage = mkdtempSync(path.join(tmpdir(), 'kdg-pack-'));
const original = new Map();
function update(file, bytes) {
  const before = existsSync(file) ? readFileSync(file) : null;
  if (before?.equals(Buffer.from(bytes))) return;
  original.set(file, before);
  writeFileSync(file, bytes);
}

function npm(args, capture = false) {
  return execFileSync(process.execPath, [process.env.npm_execpath, ...args], {
    env: { ...process.env, KDG_PACKAGES_DIR: stage },
    stdio: capture ? ['ignore', 'pipe', 'inherit'] : 'inherit',
    encoding: 'utf8',
  });
}

try {
  for (const [file, data] of [['package.json', root], [manifests[0], core], [manifests[1], react], ['package-lock.json', lock]]) {
    update(file, JSON.stringify(data, null, 2) + '\n');
  }
  update('README.md', readme);
  const license = readFileSync('LICENSE');
  for (const name of names) {
    const dir = path.join('packages', name);
    const guide = path.join(dir, 'README.md');
    update(guide, versionedReadme(guide));
    update(path.join(dir, 'LICENSE'), license);
  }
  npm(['run', 'typecheck']);
  npm(['run', 'build', '-w', core.name, '-w', react.name]);

  for (const name of names) {
    const [pack] = JSON.parse(npm(['pack', '-w', name, '--json', '--pack-destination', stage], true));
    const files = new Set(pack.files.map(file => file.path));
    if (pack.filename !== archive(name, version) ||
        !['package.json', 'README.md', 'LICENSE', 'dist/index.js', 'dist/index.cjs', 'dist/index.d.ts', 'dist/index.d.cts'].every(f => files.has(f))) {
      throw new Error(`Paquete incompleto o versión incorrecta en ${name}.`);
    }
  }

  // El manual prueba la candidata antes de reemplazar las descargas de la entrega anterior.
  npm(['run', 'build', '-w', 'kdatagrid-docs']);
  mkdirSync('dist', { recursive: true });
  for (const name of names) {
    const file = archive(name, version);
    update(path.join('dist', file), readFileSync(path.join(stage, file)));
  }
  if (previous !== version) {
    for (const name of names) {
      const old = path.join('dist', archive(name, previous));
      if (!existsSync(old)) continue;
      original.set(old, readFileSync(old));
      unlinkSync(old);
    }
  }
  console.log(`Distribución ${version} lista en dist/. Revisá los cambios antes de publicarla.`);
} catch (error) {
  for (const [file, bytes] of original) {
    if (bytes !== null) writeFileSync(file, bytes);
    else if (existsSync(file)) unlinkSync(file);
  }
  throw error;
} finally {
  for (const file of readdirSync(stage)) unlinkSync(path.join(stage, file));
  rmdirSync(stage);
}
