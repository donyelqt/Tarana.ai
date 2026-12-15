#!/usr/bin/env node
const url = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
const anon = process.env.SUPABASE_ANON_KEY || "";
const service = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

if (!url || !anon || !service) {
  console.error("FAIL: set SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

let failures = 0;
const check = (name, ok, detail) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}  ${detail}`);
  if (!ok) failures++;
};

const selectRows = (key, table, query = "") =>
  fetch(`${url}/rest/v1/${table}${query}`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  });

const main = async () => {
  for (const table of ["places", "itinerary_embeddings", "users"]) {
    const r = await selectRows(anon, table, "?select=*&limit=1");
    let bodyEmpty = false;
    if (r.ok) {
      const body = await r.json();
      bodyEmpty = Array.isArray(body) && body.length === 0;
    }
    const denied = r.status === 401 || r.status === 403 || (r.ok && bodyEmpty);
    check(`anon ${table} denied`, denied, `HTTP ${r.status}${r.ok ? (bodyEmpty ? " [] (RLS-filtered)" : " with rows") : ""} (want 401/403 or 200 [])`);
  }

  const sr = await selectRows(service, "places", "?select=id&limit=1");
  const srOk = sr.ok;
  check("service places select succeeds", srOk, `HTTP ${sr.status} (want 2xx)`);

  if (failures > 0) {
    console.error("FAIL: RLS deny-all not fully verified");
    process.exit(1);
  }
  console.log("SMOKE OK: RLS deny-all live, service path intact");
  process.exit(0);
};

main().catch((e) => {
  console.error("FAIL: probe crashed:", e);
  process.exit(1);
});
