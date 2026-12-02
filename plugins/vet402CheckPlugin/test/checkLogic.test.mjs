import { test } from "node:test";
import assert from "node:assert/strict";
import {
  fetchVet402Check,
  normalizeVet402Check,
  recommendationFromBody,
} from "../dist/checkLogic.mjs";

test("recommendationFromBody: ALLOW/WARN/BLOCK only", () => {
  assert.equal(recommendationFromBody({ recommendation: "ALLOW" }), "ALLOW");
  assert.equal(recommendationFromBody({ recommendation: "block" }), "BLOCK");
  assert.equal(recommendationFromBody({ recommendation: null }), null);
});

test("normalizeVet402Check: BLOCK stops payment", () => {
  const s = normalizeVet402Check("https://example.test/x", {
    recommendation: "BLOCK",
  });
  assert.equal(s.verdict, "BLOCK");
  assert.equal(s.should_stop_payment, true);
  assert.equal(s.fail_open, false);
});

test("normalizeVet402Check: fail-open on network error", () => {
  const s = normalizeVet402Check("https://example.test/x", null, "network_error");
  assert.equal(s.verdict, "ALLOW");
  assert.equal(s.should_stop_payment, false);
  assert.equal(s.fail_open, true);
});

test("normalizeVet402Check: missing recommendation -> WARN, no stop", () => {
  const s = normalizeVet402Check("https://example.test/x", {
    not_in_catalog: true,
    recommendation: null,
  });
  assert.equal(s.verdict, "WARN");
  assert.equal(s.should_stop_payment, false);
});

test("fetchVet402Check: mocked ALLOW", async () => {
  const fetchImpl = async () => ({
    ok: true,
    status: 200,
    text: async () =>
      JSON.stringify({ recommendation: "ALLOW", canonical_url: "https://a.test" }),
  });
  const r = await fetchVet402Check("https://a.test", { fetchImpl });
  assert.equal(r.ok, true);
  assert.equal(r.body.recommendation, "ALLOW");
});

test("fetchVet402Check: names itself in User-Agent", async () => {
  let headers;
  const fetchImpl = async (_url, init) => {
    headers = init.headers;
    return { ok: true, status: 200, text: async () => "{}" };
  };
  await fetchVet402Check("https://a.test", { fetchImpl });
  assert.match(headers["User-Agent"], /^game-vet402-check\/\d+\.\d+\.\d+$/);
});
