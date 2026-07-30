import assert from "node:assert/strict";
import test from "node:test";
import {linkedinMap, observationFact, resolveNamedIntent} from "../src/twin.mjs";

test("draft intent resolves without credentials and never selects publish", () => {
  const result = resolveNamedIntent(linkedinMap(), "prepare-first-channel-draft");
  assert.equal(result.resolved, true);
  assert.deepEqual(result.plan.map((step) => step.uri), ["linkedin://host/post/command/draft"]);
});

test("publish fails closed on the named OAuth handle", () => {
  const result = resolveNamedIntent(linkedinMap(), "publish-approved-post");
  assert.equal(result.resolved, false);
  assert.equal(result.gap.kind, "credential_missing");
  assert.equal(result.gap.detail, "linkedin-oauth");
});

test("observation is query-only and contains no credential material", () => {
  const fact = observationFact({drafts: [{id: "one"}], observedAt: "2026-07-30T00:00:00.000Z"});
  assert.match(fact.uri, /\/query\//);
  assert.equal(fact.payload.external_publish_enabled, false);
  assert.doesNotMatch(JSON.stringify(fact), /access[_-]?token|password|api[_-]?key/i);
});
