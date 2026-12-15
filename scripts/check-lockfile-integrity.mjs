#!/usr/bin/env node

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.cwd();
const LOCKFILE = join(ROOT, 'pnpm-lock.yaml');
const PACKAGE_JSON = join(ROOT, 'package.json');
const COMPETING = ['package-lock.json', 'npm-shrinkwrap.json', 'yarn.lock', 'bun.lock', 'bun.lockb'];
const EXPECTED_MANAGER_PREFIX = 'pnpm@9.';

const failures = [];

function fail(message) {
  failures.push(message);
  console.error(`lockfile-hygiene: FAIL — ${message}`);
}

let resolutionCount = 0;
let integrityCount = 0;
let pin = '';

if (!existsSync(LOCKFILE)) {
  fail('pnpm-lock.yaml is missing');
} else {
  const text = readFileSync(LOCKFILE, 'utf8');

  for (const other of COMPETING) {
    if (existsSync(join(ROOT, other))) {
      fail(`competing lockfile present: ${other} (one authoritative lockfile only)`);
    }
  }

  const resolutions = text.match(/^ *resolution: \{[^}]*\}/gm) ?? [];
  if (resolutions.length === 0) {
    fail('no resolution entries found — unexpected lockfile shape');
  }
  resolutionCount = resolutions.length;
  integrityCount = resolutions.filter((entry) => /integrity:\s*sha512-/.test(entry)).length;
  if (integrityCount < resolutionCount) {
    fail(`${resolutionCount - integrityCount}/${resolutionCount} resolution entries lack a sha512 integrity hash`);
  }

  if (/^\s*registry:/m.test(text)) {
    fail('custom `registry:` override present (default registry only)');
  }
  if (/(^|\s)tarball:\s*\S/m.test(text)) {
    fail('`tarball:` URL present (default registry tarballs only)');
  }
  if (/^\s+specifier:\s*(?:file|link):/m.test(text)) {
    fail('`file:`/`link:` dependency specifier present (registry packages only)');
  }
  if (/^\s+specifier:\s*git(?:\+[a-z]+)?:\S/m.test(text)) {
    fail('`git:` dependency specifier present (registry packages only)');
  }
}

try {
  pin = JSON.parse(readFileSync(PACKAGE_JSON, 'utf8')).packageManager ?? '';
  if (!pin.startsWith(EXPECTED_MANAGER_PREFIX)) {
    fail(`package.json packageManager pin is ${JSON.stringify(pin)} (expected ${EXPECTED_MANAGER_PREFIX}x)`);
  }
} catch (error) {
  fail(`could not read package.json packageManager pin: ${error.message}`);
}

if (failures.length > 0) {
  process.exit(1);
}
console.log(
  `lockfile-hygiene: OK — ${resolutionCount} resolution entries, ` +
    `${integrityCount} with sha512 integrity, ` +
    'no competing lockfiles, no registry overrides, no tarball URLs, ' +
    `packageManager pin ${pin} OK`
);
