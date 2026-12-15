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

const rpc = (key, fn, body) =>
  fetch(`${url}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

const NO_USER = "00000000-0000-0000-0000-000000000000";

const main = async () => {
  const anonChecks = [
    ["refund_credits", { p_user_id: NO_USER, p_amount: 1, p_service: "probe", p_idempotency_key: `revoke-probe-${Date.now()}` }],
    ["consume_credits", { p_user_id: NO_USER, p_amount: 1, p_service: "probe" }],
    ["get_available_credits", { p_user_id: NO_USER }],
  ];
  for (const [fn, body] of anonChecks) {
    const r = await rpc(anon, fn, body);
    const denied = r.status === 401 || r.status === 403;
    check(`anon ${fn} denied`, denied, `HTTP ${r.status} (want 401/403)`);
  }

  const vec = Array(768).fill(0.1);
  const rVec = await rpc(anon, "match_activity_embeddings", { query_embedding: vec, match_count: 5 });
  const vecDenied = rVec.status === 401 || rVec.status === 403;
  check("anon match_activity_embeddings denied", vecDenied, `HTTP ${rVec.status} (want 401/403)`);

  const rSvc = await rpc(service, "get_available_credits", { p_user_id: NO_USER });
  check("service get_available_credits works", rSvc.ok, `HTTP ${rSvc.status} (want 2xx)`);

  console.log(failures === 0 ? "\nRESULT: PASS — revoke live, service path intact" : `\nRESULT: FAIL — ${failures} check(s) failed`);
  process.exit(failures === 0 ? 0 : 1);
};

main();
