import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const command = fileURLToPath(new URL('./version.mjs', import.meta.url));
let directory: string;

function fixture(version: string): void {
  for (const [name, value] of [
    ['package.json', { name: 'release-fixture', version }],
    ['package-lock.json', { version, packages: { '': { version }, dependency: { version: '9.8.7' } } }],
    ['manifest.json', { manifest_version: 3, version, permissions: ['storage'] }],
  ] as const) writeFileSync(join(directory, name), JSON.stringify(value));
}

function read(name: string) {
  return JSON.parse(readFileSync(join(directory, name), 'utf8'));
}

function run(operation: string): string {
  return execFileSync(process.execPath, [command, operation], { cwd: directory, encoding: 'utf8', stdio: 'pipe' });
}

describe('release version command', () => {
  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'spoiler-shield-version-'));
    fixture('1.2.3');
  });
  afterEach(() => rmSync(directory, { recursive: true, force: true }));

  it.each([
    ['patch', '1.2.4'],
    ['minor', '1.3.0'],
    ['major', '2.0.0'],
  ])('%s updates every release version and preserves unrelated metadata', (operation, expected) => {
    run(operation);
    expect(read('package.json').version).toBe(expected);
    const lock = read('package-lock.json');
    expect(lock.version).toBe(expected);
    expect(lock.packages[''].version).toBe(expected);
    expect(lock.packages.dependency.version).toBe('9.8.7');
    expect(read('manifest.json')).toEqual({ manifest_version: 3, version: expected, permissions: ['storage'] });
  });

  it('supports feature releases before 1.0', () => {
    fixture('0.1.7');
    run('minor');
    expect(read('manifest.json').version).toBe('0.2.0');
  });

  it('checks matching versions without changing them', () => {
    const before = readFileSync(join(directory, 'manifest.json'), 'utf8');
    expect(run('check')).toContain('1.2.3');
    expect(readFileSync(join(directory, 'manifest.json'), 'utf8')).toBe(before);
  });

  it.each(['manifest', 'lock', 'lock-root'])('rejects a mismatched %s before writing a bump', (target) => {
    if (target === 'manifest') writeFileSync(join(directory, 'manifest.json'), JSON.stringify({ version: '1.2.2' }));
    else {
      const lock = read('package-lock.json');
      if (target === 'lock') lock.version = '1.2.2';
      else lock.packages[''].version = '1.2.2';
      writeFileSync(join(directory, 'package-lock.json'), JSON.stringify(lock));
    }
    expect(() => run('check')).toThrow(/Versions differ/);
    expect(() => run('patch')).toThrow(/Versions differ/);
    expect(read('package.json').version).toBe('1.2.3');
  });

  it.each(['0.0.0', '01.2.3', '1.2', '1.2.3.4', '1.2.3-beta', '65536.0.0'])('rejects invalid release version %s', (version) => {
    fixture(version);
    expect(() => run('check')).toThrow();
    expect(() => run('patch')).toThrow();
    expect(read('package.json').version).toBe(version);
  });

  it('rejects an overflowing component before writing any files', () => {
    fixture('1.2.65535');
    expect(() => run('patch')).toThrow(/Invalid Chrome extension version/);
    expect(read('manifest.json').version).toBe('1.2.65535');
    expect(read('package.json').version).toBe('1.2.65535');
  });

  it('rejects unsupported bump types', () => {
    expect(() => run('prerelease')).toThrow(/Usage:/);
    expect(read('package.json').version).toBe('1.2.3');
  });
});
