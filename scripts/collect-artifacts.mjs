// Copies release builds into release/ with stable, GitHub-friendly names.
// Usage: node scripts/collect-artifacts.mjs [portable|installer|all]
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const version = pkg.version;
const mode = process.argv[2] || 'all';
const releaseDir = path.join(ROOT, 'release');

fs.mkdirSync(releaseDir, { recursive: true });

function copyWithName(source, name) {
  const target = path.join(releaseDir, name);
  fs.copyFileSync(source, target);
  const sizeMb = (fs.statSync(target).size / (1024 * 1024)).toFixed(1);
  console.log(`  ${name} (${sizeMb} MB)`);
  return target;
}

if (mode === 'portable' || mode === 'all') {
  const portableCandidates = [
    path.join(ROOT, 'target', 'release', 'downloads-sorter.exe'),
    path.join(ROOT, 'target', 'x86_64-pc-windows-msvc', 'release', 'downloads-sorter.exe'),
  ];
  const portable = portableCandidates.find((file) => fs.existsSync(file));
  if (!portable) {
    console.error('Portable build not found. Checked:');
    for (const file of portableCandidates) console.error(`  ${file}`);
    process.exit(1);
  }
  console.log('Portable:');
  copyWithName(portable, `DownloadsSorter-Portable-${version}.exe`);
}

if (mode === 'installer' || mode === 'all') {
  const bundleDir = path.join(ROOT, 'target', 'release', 'bundle', 'nsis');
  const installer = fs.existsSync(bundleDir)
    ? fs.readdirSync(bundleDir)
        .filter((name) => name.toLowerCase().endsWith('-setup.exe'))
        .map((name) => path.join(bundleDir, name))[0]
    : null;
  if (!installer) {
    console.error(`NSIS installer not found in ${bundleDir}`);
    process.exit(1);
  }
  console.log('Installer:');
  copyWithName(installer, `DownloadsSorter-Setup-${version}.exe`);
}

// SHA-256 checksums for the assets that were just collected.
const assets = fs.readdirSync(releaseDir)
  .filter((name) => /^DownloadsSorter-(Portable|Setup)-.+\.exe$/.test(name))
  .sort();
if (assets.length) {
  const lines = assets.map((name) => {
    const hash = crypto.createHash('sha256').update(fs.readFileSync(path.join(releaseDir, name))).digest('hex');
    return `${hash}  ${name}`;
  });
  fs.writeFileSync(path.join(releaseDir, 'SHA256SUMS.txt'), `${lines.join('\n')}\n`);
  console.log('SHA256SUMS.txt:');
  for (const line of lines) console.log(`  ${line}`);
}
