#!/usr/bin/env node

import { readFileSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';

const BASELINE_PATH = join(process.cwd(), 'scripts', 'bundle-baseline.json');
const TOLERANCE = 1.1; 

function firstLoadSizes() {
  const manifestPath = join(process.cwd(), '.next', 'app-build-manifest.json');
  const buildManifestPath = join(process.cwd(), '.next', 'build-manifest.json');
  if (!existsSync(manifestPath)) {
    console.error('No .next/app-build-manifest.json — run `pnpm run build` first.');
    process.exit(1);
  }
  const appManifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const sharedSet = existsSync(buildManifestPath)
    ? new Set(JSON.parse(readFileSync(buildManifestPath, 'utf8')).rootMainFiles ?? [])
    : new Set();
  let shared = 0;
  const root = join(process.cwd(), '.next');
  for (const f of sharedSet) {
    try { shared += statSync(join(root, f)).size; } catch {  }
  }
  const routes = {};
  for (const [route, files] of Object.entries(appManifest.pages ?? {})) {
    let total = 0;
    for (const f of files) {
      if (sharedSet.has(f)) continue; 
      try { total += statSync(join(root, f)).size; } catch {  }
    }
    routes[route] = Math.round((total + shared) / 1024);
  }
  return routes;
}

const baseline = existsSync(BASELINE_PATH)
  ? JSON.parse(readFileSync(BASELINE_PATH, 'utf8'))
  : null;

if (!baseline || Object.keys(baseline).length === 0) {
  console.error('No baseline at scripts/bundle-baseline.json — commit one first.');
  process.exit(1);
}

const current = firstLoadSizes();
let failed = false;
for (const [route, baseKB] of Object.entries(baseline)) {
  const nowKB = current[route];
  if (nowKB === undefined) {
    console.error(`FAIL ${route}: route missing from current build (was ${baseKB} kB)`);
    failed = true;
    continue;
  }
  const limit = baseKB * TOLERANCE;
  const status = nowKB > limit ? 'FAIL' : 'ok';
  if (nowKB > limit) failed = true;
  console.log(`${status} ${route}: ${nowKB} kB (baseline ${baseKB} kB, limit ${Math.round(limit)} kB)`);
}

console.log(failed ? '\nBUNDLE BUDGET FAIL' : '\nBUNDLE BUDGET OK');
process.exit(failed ? 1 : 0);