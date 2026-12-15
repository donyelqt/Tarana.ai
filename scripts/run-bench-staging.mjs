#!/usr/bin/env node
import { spawnSync } from 'node:child_process';

const PROD_HOSTS = new Set(['tarana-ai.vercel.app', 'tarana.ai', 'www.tarana.ai']);

const baseUrl = process.env.BENCH_BASE_URL?.trim();
if (!baseUrl) {
  console.error('[bench:staging] Set BENCH_BASE_URL to an explicit non-production target.');
  console.error('[bench:staging] Example: BENCH_BASE_URL=https://tarana-ai-git-staging.vercel.app pnpm run bench:staging');
  process.exit(1);
}

let host;
try {
  host = new URL(baseUrl).hostname;
} catch {
  console.error(`[bench:staging] BENCH_BASE_URL is not a valid URL: ${baseUrl}`);
  process.exit(1);
}

if (PROD_HOSTS.has(host)) {
  console.error(`[bench:staging] Refusing to bench production host "${host}".`);
  console.error('[bench:staging] The bench bypass is disabled in production; use a preview/staging URL.');
  process.exit(1);
}

const result = spawnSync(
  'k6',
  ['run', `--env`, `BASE_URL=${baseUrl}`, 'bench/k6-itinerary.js'],
  { stdio: 'inherit', shell: process.platform === 'win32' }
);

process.exit(result.status ?? 1);
