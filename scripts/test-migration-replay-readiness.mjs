import test from "node:test";
import assert from "node:assert/strict";
import { assessReplayReadiness } from "./report-migration-replay-readiness.mjs";

const provenanceHeader = "identity_relationship,review_disposition";
const historyHeader = "source_relationship";
const sourceHeader = "review_disposition";
const dependencyHeader = "review_disposition";

function fixtures({ unknownSource = 1, unknownHistory = 1, dbOnly = 1, sourceCandidates = 30, dependencyCandidates = 30 } = {}) {
  // Keep at least one well-formed row even when the unknown-row count is zero.
  const provenance = [provenanceHeader, "matched,reviewed"];
  for (let i = 0; i < unknownSource; i += 1) provenance.push("unknown,unreviewed");
  const history = [historyHeader];
  for (let i = 0; i < unknownHistory; i += 1) history.push("unknown");
  for (let i = 0; i < dbOnly; i += 1) history.push("db_only_unresolved");
  const sourceMap = [sourceHeader];
  for (let i = 0; i < sourceCandidates; i += 1) sourceMap.push("candidate_unverified");
  const dependencyMap = [dependencyHeader];
  for (let i = 0; i < dependencyCandidates; i += 1) dependencyMap.push("dependency_map_read_only_candidate_unverified");
  return {
    provenanceCsv: provenance.join("\n"),
    historyCsv: history.join("\n"),
    sourceMapCsv: sourceMap.join("\n"),
    dependencyMapCsv: dependencyMap.join("\n"),
  };
}

test("blocks replay while provenance and remote history identities remain unknown", () => {
  const result = assessReplayReadiness(fixtures());
  assert.equal(result.status, "BLOCKED");
  assert.equal(result.replayExecuted, false);
  assert.ok(result.blockers.some((item) => item.includes("unknown/unreviewed")));
  assert.ok(result.blockers.some((item) => item.includes("history rows remain unmapped")));
});

test("keeps the replay blocked when source or dependency map coverage is incomplete", () => {
  const result = assessReplayReadiness(fixtures({ sourceCandidates: 29, dependencyCandidates: 28 }));
  assert.equal(result.status, "BLOCKED");
  assert.ok(result.blockers.some((item) => item.includes("source mappings")));
  assert.ok(result.blockers.some((item) => item.includes("dependency mappings")));
});

test("requires the one unresolved Production-only history row", () => {
  const result = assessReplayReadiness(fixtures({ dbOnly: 0 }));
  assert.equal(result.status, "BLOCKED");
  assert.ok(result.blockers.some((item) => item.includes("unresolved Production-only")));
});

test("does not treat candidate-only mapping coverage as verified replay readiness", () => {
  const result = assessReplayReadiness(fixtures({ unknownSource: 0, unknownHistory: 0 }));
  assert.equal(result.status, "REVIEW_REQUIRED");
  assert.deepEqual(result.blockers, []);
  assert.equal(result.replayExecuted, false);
});

test("rejects malformed CSV row shapes", () => {
  assert.throws(() => assessReplayReadiness({
    ...fixtures(),
    historyCsv: "source_relationship\nunknown,extra",
  }), /invalid column count/);
});
