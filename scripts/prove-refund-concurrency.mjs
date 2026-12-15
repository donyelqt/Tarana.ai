#!/usr/bin/env node
const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, PROBE_USER_ID, STAGING_OK } = process.env;

let failures = 0;
const check = (name, cond, detail = "") => {
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (!cond) failures++;
};

if (STAGING_OK !== "yes") {
  console.error("Refusing: set STAGING_OK=yes. Staging only — never prod.");
  process.exit(2);
}
for (const [k, v] of Object.entries({ SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, PROBE_USER_ID })) {
  if (!v) {
    console.error(`Missing env: ${k}`);
    process.exit(2);
  }
}

const URL = SUPABASE_URL.replace(/\/$/, "");
const KEY = SUPABASE_SERVICE_ROLE_KEY;
const UID = PROBE_USER_ID;
const RUN = `prove:${Date.now()}:`;
const H = {
  apikey: KEY,
  Authorization: `Bearer ${KEY}`,
  "Content-Type": "application/json",
};

const rpc = async (fn, body) => {
  const r = await fetch(`${URL}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: H,
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`${fn} HTTP ${r.status}: ${await r.text()}`);
  return r.json();
};

const getUsed = async () => {
  const r = await fetch(`${URL}/rest/v1/user_profiles?id=eq.${UID}&select=credits_used_today`, { headers: H });
  if (!r.ok) throw new Error(`profile read HTTP ${r.status}: ${await r.text()}`);
  const rows = await r.json();
  if (!rows.length) throw new Error(`probe user ${UID} not found`);
  return rows[0].credits_used_today;
};

const cleanup = async (origUsed) => {
  let guard = 0;
  while ((await getUsed()) < origUsed && guard++ < 30) {
    await rpc("consume_credits", {
      p_user_id: UID,
      p_amount: 1,
      p_service: "tarana_gala",
      p_description: `${RUN}restore`,
    });
  }
  await fetch(
    `${URL}/rest/v1/credit_transactions?or=(description.like.${encodeURIComponent(RUN)}*,idempotency_key.like.${encodeURIComponent(RUN)}*)`,
    { method: "DELETE", headers: H }
  );
};

const main = async () => {
  console.log(`Run id: ${RUN}  user: ${UID}`);

  const orig = await getUsed();
  console.log(`Baseline credits_used_today = ${orig}`);

  let guard = 0;
  while ((await getUsed()) < 5 && guard++ < 12) {
    const ok = await rpc("consume_credits", {
      p_user_id: UID,
      p_amount: 1,
      p_service: "tarana_gala",
      p_description: `${RUN}setup`,
    });
    if (ok !== true) break; 
  }
  const U = await getUsed();
  console.log(`Headroom level credits_used_today = ${U}`);

  const keySame = `${RUN}same`;
  const sameResults = await Promise.all(
    Array.from({ length: 10 }, () =>
      rpc("refund_credits", {
        p_user_id: UID,
        p_amount: 1,
        p_service: "tarana_gala",
        p_description: `${RUN}same`,
        p_idempotency_key: keySame,
      })
    )
  );
  const sameTrue = sameResults.filter((v) => v === true).length;
  check("same-key storm applies exactly once", sameTrue === 1, `${sameTrue}/10 TRUE`);

  const U1 = await getUsed();
  const K = Math.max(U1, 0);
  let distinctTrue = 0;
  if (K > 0) {
    const distinctResults = await Promise.all(
      Array.from({ length: K }, (_, i) =>
        rpc("refund_credits", {
          p_user_id: UID,
          p_amount: 1,
          p_service: "tarana_gala",
          p_description: `${RUN}distinct`,
          p_idempotency_key: `${RUN}distinct:${i}`,
        })
      )
    );
    distinctTrue = distinctResults.filter((v) => v === true).length;
  }
  check("distinct-key storm applies every time", distinctTrue === K, `${distinctTrue}/${K} TRUE`);

  const U2 = await getUsed();
  check("counter moved exactly -(1+K)", U2 === Math.max(0, U - 1 - K), `${U} -> ${U2}, expected ${Math.max(0, U - 1 - K)}`);

  await cleanup(orig);
  const U3 = await getUsed();
  check("counter restored to baseline", U3 === orig, `${U3} vs ${orig}`);
  const leftover = await (
    await fetch(
      `${URL}/rest/v1/credit_transactions?or=(description.like.${encodeURIComponent(RUN)}*,idempotency_key.like.${encodeURIComponent(RUN)}*)&select=id`,
      { headers: H }
    )
  ).json();
  check("no probe rows left", leftover.length === 0, `${leftover.length} remaining`);

  if (failures > 0) {
    console.log(`\nRESULT: FAIL (${failures} check(s) broken)`);
    process.exit(1);
  }
  console.log("\nRESULT: PASS — idempotent refunds proven on this database.");
};

main().catch(async (e) => {
  console.error("SCRIPT ERROR (state may need manual review):", e?.message || e);
  process.exit(2);
});
