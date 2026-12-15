#!/usr/bin/env node
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const DIR = 'supabase/migrations';
const NAME = /^\d{14}_[a-z0-9][a-z0-9_-]*\.sql$/;

const files = readdirSync(DIR)
  .filter((f) => f.endsWith('.sql'))
  .sort();

const failures = [];
const seen = new Map();

for (const file of files) {
  const path = join(DIR, file);

  if (!NAME.test(file)) {
          failures.push(
        `${file}\n    does not match <14-digit version>_<slug>.sql — it will sort by its literal name, ` +
          `not by when the change happened, and supabase db push will treat it as never-applied work.`
      );
    continue;
  }

  const version = file.slice(0, 14);
  if (seen.has(version)) {
    failures.push(`${file}\n    duplicates version ${version} already used by ${seen.get(version)}.`);
  } else {
    seen.set(version, file);
  }

  if (!readFileSync(path, 'utf8').trim()) {
    failures.push(`${file}\n    is empty. A migration that does nothing is either a mistake or belongs in a comment.`);
  }
}

if (failures.length) {
  console.error(`Migration hygiene: ${failures.length} problem(s) in ${DIR}\n`);
  for (const f of failures) console.error(`  - ${f}\n`);
  console.error(
    'Renaming an already-applied migration is itself risky: the version is the primary key in\n' +
      'supabase_migrations.schema_migrations, so a rename reads as a brand-new pending migration.\n' +
      'Check whether the object is live before renaming, and prefer adding a follow-up migration.'
  );
  process.exit(1);
}

console.log(`Migration hygiene OK: ${files.length} files, all versioned and uniquely ordered.`);
