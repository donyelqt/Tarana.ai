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

const h = (key) => ({ apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" });

const main = async () => {
  const sel = await fetch(`${url}/rest/v1/saved_meals?select=id&limit=1000`, { headers: h(anon) });
  const rows = await sel.json().catch(() => null);
  check("anon SELECT saved_meals isolated", sel.ok && Array.isArray(rows) && rows.length === 0,
    `HTTP ${sel.status}, ${Array.isArray(rows) ? rows.length : "?"} rows (want 0)`);

  const ins = await fetch(`${url}/rest/v1/saved_meals`, {
    method: "POST",
    headers: h(anon),
    body: JSON.stringify({ user_id: "00000000-0000-0000-0000-000000000001", cafe_name: "rls-probe", meal_type: "probe", price: 1 }),
  });
  check("anon INSERT saved_meals denied", !ins.ok, `HTTP ${ins.status} (want 4xx)`);

  const real = await fetch(`${url}/rest/v1/saved_meals?select=id,meal_type&limit=1`, { headers: h(service) });
  const realRows = await real.json().catch(() => []);
  const realRow = Array.isArray(realRows) && realRows[0] ? realRows[0] : null;
  const beforeMealType = realRow?.meal_type;
  if (realRow) {
    const upd = await fetch(`${url}/rest/v1/saved_meals?id=eq.${realRow.id}`, {
      method: "PATCH",
      headers: h(anon),
      body: JSON.stringify({ meal_type: "rls-probe-write" }),
    });
    const after = await fetch(`${url}/rest/v1/saved_meals?select=meal_type&id=eq.${realRow.id}`, { headers: h(service) })
      .then(r => r.json()).catch(() => []);
    const afterMealType = Array.isArray(after) && after[0] ? after[0].meal_type : undefined;
    check("anon UPDATE saved_meals no-effect", upd.status !== 500 && afterMealType === beforeMealType,
      `HTTP ${upd.status}, meal_type ${JSON.stringify(beforeMealType)} -> ${JSON.stringify(afterMealType)} (want unchanged)`);
  } else {
    check("anon UPDATE saved_meals no-effect", false, "no service-role row available to probe");
  }

  if (realRow) {
    const del = await fetch(`${url}/rest/v1/saved_meals?id=eq.${realRow.id}`, { method: "DELETE", headers: h(anon) });
    const still = await fetch(`${url}/rest/v1/saved_meals?select=id&id=eq.${realRow.id}`, { headers: h(service) })
      .then(r => r.json()).catch(() => []);
    check("anon DELETE saved_meals no-effect", del.status !== 500 && Array.isArray(still) && still.length === 1,
      `HTTP ${del.status}, row still exists: ${Array.isArray(still) && still.length === 1}`);
  } else {
    check("anon DELETE saved_meals no-effect", false, "no service-role row available to probe");
  }

  const svc = await fetch(`${url}/rest/v1/saved_meals?select=id&limit=1`, { headers: h(service) });
  check("service-role saved_meals works", svc.ok, `HTTP ${svc.status} (want 2xx)`);

  console.log(failures === 0 ? "\nRESULT: PASS — anon surface closed, service path intact" : `\nRESULT: FAIL — ${failures} check(s) failed`);
  process.exit(failures === 0 ? 0 : 1);
};

main();