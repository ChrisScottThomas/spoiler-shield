import { readFileSync, writeFileSync } from 'node:fs';

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));

function partsOf(version) {
  if (typeof version !== 'string' || !/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version)) {
    throw new Error(`Expected major.minor.patch, received ${JSON.stringify(version)}`);
  }
  const parts = version.split('.').map(Number);
  // Chrome accepts integers up to 65535 and rejects an all-zero version.
  if (parts.some((part) => part > 65535) || parts.every((part) => part === 0)) {
    throw new Error(`Invalid Chrome extension version: ${version}`);
  }
  return parts;
}

try {
  const [operation, ...extra] = process.argv.slice(2);
  if (extra.length || !['check', 'major', 'minor', 'patch'].includes(operation)) {
    throw new Error('Usage: node scripts/version.mjs check|major|minor|patch');
  }

  const pkg = readJson('package.json');
  const lock = readJson('package-lock.json');
  const manifest = readJson('manifest.json');
  const current = pkg.version;
  const parts = partsOf(current);
  if (lock.version !== current || lock.packages?.['']?.version !== current || manifest.version !== current) {
    throw new Error('Versions differ between package.json, package-lock.json and manifest.json. Align them before continuing.');
  }

  if (operation === 'check') {
    console.log(`Release versions match: ${current}`);
  } else {
    const index = ['major', 'minor', 'patch'].indexOf(operation);
    parts[index] += 1;
    parts.fill(0, index + 1);
    const next = parts.join('.');
    partsOf(next); // Validate before writing any file.
    pkg.version = next;
    lock.version = next;
    lock.packages[''].version = next;
    manifest.version = next;
    for (const [path, value] of [['package.json', pkg], ['package-lock.json', lock], ['manifest.json', manifest]]) {
      writeFileSync(path, JSON.stringify(value, null, 2) + '\n');
    }
    console.log(`Release version: ${current} → ${next}`);
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
