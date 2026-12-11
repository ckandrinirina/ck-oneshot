import { expect, mock, test } from "claude-code/testing";

import { parentOf, shouldCompact } from "../../hooks/mod/logic";

test("parentOf walks up one directory and stops at the root", async () => {
  expect(parentOf("/a/b/c")).toBe("/a/b");
  expect(parentOf("/a/b/")).toBe("/a");
  expect(parentOf("/a")).toBe("/");
  expect(parentOf("/")).toBe("/");
});

test("commit attribution is empty while a one-shot run is live", async ($, on) => {
  on("session.cwd", () => ({ value: "/p/src" }));
  on("fs.exists", (_$, e) => ({ value: e.path === "/p/.ck-oneshot" || e.path === "/p/.git" }));
  on("attribution.text", (_$, e) => ({ text: e.text }));
  expect((await $.attribution.text({ kind: "commit", text: "Co-Authored-By: x" })).text).toBe("");
});

test("commit attribution is untouched outside a one-shot run", async ($, on) => {
  on("session.cwd", () => ({ value: "/p" }));
  on("fs.exists", (_$, e) => ({ value: e.path === "/p/.git" }));
  on("attribution.text", (_$, e) => ({ text: e.text }));
  expect((await $.attribution.text({ kind: "commit", text: "Co-Authored-By: x" })).text).toBe(
    "Co-Authored-By: x",
  );
});

test("shouldCompact needs two builders, none live, and an answered turn", async () => {
  expect(shouldCompact({ reason: "answer", builders: 2, live: false })).toBe(true);
  expect(shouldCompact({ reason: "answer", builders: 1, live: false })).toBe(false);
  expect(shouldCompact({ reason: "answer", builders: 3, live: true })).toBe(false);
  expect(shouldCompact({ reason: "error", builders: 3, live: false })).toBe(false);
});

test("compaction waits for background builders, then runs once", async ($, on) => {
  const clock = mock.clock(on);
  let live = true;
  let compacted = 0;
  on("agent.list", () => ({
    // Only the two fields the mod reads; the rest of AgentInfo does not matter here.
    value: (live ? [{ type: "ck-oneshot:unit-builder", status: "running" }] : []) as never,
  }));
  on("ui.toast", () => ({ value: undefined }));
  on("session.usage", () => ({ value: { startedAt: 0, context: { window: 1_000_000, tokens: 420_000 }, rateLimits: [] } }));
  on("session.compact", () => {
    compacted += 1;
    return { skip: "the test keeps its messages" };
  });
  on("tool.call", () => ({ result: "dispatched" }));
  on("turn.start", (_$, e) => ({ turnId: e.turnId }));
  on("turn.complete", () => ({ text: "" }));
  const end = (turnId: string) =>
    $.turn.complete({ turnId, reason: "answer", answer: "", durationMs: 1, isAborted: false });

  // Turn 1 dispatches a builder and a fixer; one is still running when it ends.
  await $.turn.start({ text: "/ck-oneshot:shot --yes", turnId: "t1" });
  await $.tool.call({ tool: "Agent", description: "T-02", prompt: "x", subagent_type: "ck-oneshot:unit-builder" });
  await $.tool.call({ tool: "Agent", description: "fix T-03", prompt: "x", subagent_type: "ck-oneshot:fixer" });
  await end("t1");
  await clock.advance(600);
  expect(compacted).toBe(0);

  // Turn 2, a notification turn, ends with nothing live.
  live = false;
  await $.turn.start({ text: "", turnId: "t2" });
  await end("t2");
  await clock.advance(600);
  expect(compacted).toBe(1);

  // Turn 3 has nothing left to compact.
  await $.turn.start({ text: "thanks", turnId: "t3" });
  await end("t3");
  await clock.advance(600);
  expect(compacted).toBe(1);
});

test("other agents never count toward compaction", async ($, on) => {
  const clock = mock.clock(on);
  let compacted = 0;
  on("agent.list", () => ({ value: [] }));
  on("session.usage", () => ({ value: { startedAt: 0, context: { window: 1_000_000, tokens: 420_000 }, rateLimits: [] } }));
  on("session.compact", () => {
    compacted += 1;
    return { skip: "x" };
  });
  on("ui.toast", () => ({ value: undefined }));
  on("tool.call", () => ({ result: "dispatched" }));
  on("turn.start", (_$, e) => ({ turnId: e.turnId }));
  on("turn.complete", () => ({ text: "" }));
  await $.turn.start({ text: "look around", turnId: "t1" });
  for (const n of [1, 2, 3])
    await $.tool.call({ tool: "Agent", description: `scout ${n}`, prompt: "x", subagent_type: "ck-oneshot:doc-reader" });
  await $.turn.complete({ turnId: "t1", reason: "answer", answer: "", durationMs: 1, isAborted: false });
  await clock.advance(600);
  expect(compacted).toBe(0);
});
