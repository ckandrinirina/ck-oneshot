// The chat's name for a one-shot or an issue run (title.ts).

import type { EngineInterface } from "claude-code";

import { detail, named } from "./chat-text";
import type { ChatName } from "./chat-text";

export async function chatName(
  $: EngineInterface,
  skill: string,
  args: string,
  _isLater: boolean,
): Promise<ChatName> {
  return runName(skill, args, (await $.session.cwd()).split("/").pop() ?? "");
}

// `folder` names a run started with no words: the project's own folder.
export function runName(skill: string, args: string, folder: string): ChatName {
  if (skill === "shot") return named("One-shot", detail(args) === "" ? folder : args);
  if (skill !== "issues") return null;
  const numbers = [...args.matchAll(/(?:^|\s|\/issues\/)#?(\d+)(?=[\s,/?#]|$)/g)].map((m) => `#${m[1]}`);
  if (numbers.length > 0)
    return `Issues · ${numbers.slice(0, 5).join(", ")}${numbers.length > 5 ? ` +${numbers.length - 5}` : ""}`;
  const label = /--label[ =]+("[^"]+"|'[^']+'|\S+)/.exec(args)?.[1]?.replace(/["']/g, "");
  if (label) return `Issues · Label ${label}`;
  if (args === "" || /--open\b/.test(args)) return "Issues · All open";
  return named("Issues", args);
}
