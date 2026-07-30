import {readFileSync} from "node:fs";
import {buildTwinFact} from "@uri-twin/core";
import {composeMap, defineCapability, resolveIntent} from "@uri-twin/core/capability";

export const baseline = JSON.parse(readFileSync(new URL("../baseline/linkedin-surface.v1.json", import.meta.url), "utf8"));

export const LINKEDIN_INTENTS = Object.freeze(Object.fromEntries(
  Object.entries(baseline.workflows).map(([name, workflow]) => [name, workflow.requires.map(String)]),
));

export function reviewedBaseline() {
  return {
    ...baseline,
    capabilities: baseline.capabilities.map((entry) => defineCapability({
      id: entry.id,
      twinFamily: baseline.twin_family,
      effect: entry.effect,
      transport: entry.transport,
      status: entry.status || "available",
      risk: entry.risk,
      requiresCredentials: entry.requires_credentials || [],
      requiresCapabilities: entry.requires_capabilities || [],
      requiresFeatureFlags: entry.requires_feature_flags || [],
      providedBy: entry.provided_by,
      summary: entry.summary,
    })),
  };
}

export function observedFromApi({drafts = []} = {}) {
  return {
    connectors: ["urirun-connector-linkedin"],
    routes: [
      "linkedin://host/doctor/query/report",
      "linkedin://host/post/command/draft",
      "linkedin://host/profile/query/read",
      "linkedin://host/post/query/list",
      "linkedin://host/post/command/publish"
    ],
    resources: drafts.map((draft) => ({
      type: "linkedin.channel-draft",
      id: draft.id,
      service: "linkedin-draft-sandbox",
      attributes: {state: draft.state, revision: draft.revision, content_hash: draft.content_hash},
    })),
  };
}

export function linkedinMap({drafts = [], credentials = [], instanceId = "local-linkedin-sandbox", observedAt} = {}) {
  return composeMap({baseline: reviewedBaseline(), observed: observedFromApi({drafts}), credentials, instanceId, observedAt});
}

export function resolveNamedIntent(map, intent) {
  const requires = LINKEDIN_INTENTS[intent];
  if (!requires) throw new Error(`linkedin_intent_unknown:${intent}`);
  return resolveIntent(map, {intent, requires});
}

export function observationFact({drafts = [], observedAt} = {}) {
  return buildTwinFact({
    twinType: "linkedin.service",
    instanceId: "local-linkedin-sandbox",
    uri: "linkedin-twin://local/service/query/observation",
    observedAt,
    freshnessMs: 60_000,
    payload: {mode: "draft-only", draft_count: drafts.length, external_publish_enabled: false},
    redacted: ["external credentials are never loaded by the twin API"],
  });
}
