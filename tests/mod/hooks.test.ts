import { expect, test } from "claude-code/testing";

import { parentOf } from "../../hooks/mod/logic";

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
