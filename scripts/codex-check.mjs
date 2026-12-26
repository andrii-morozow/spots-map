import { execFileSync, spawnSync } from "node:child_process";
import { hash } from "node:crypto";
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { resolve } from "node:path";

process.chdir(resolve(import.meta.dirname, ".."));
const event = JSON.parse(readFileSync(0, "utf8"));
const cache = "node_modules/.cache";
const state = `${cache}/codex-${hash("sha256", event.session_id)}.json`;
const script = /\.[cm]?[jt]sx?$/;
const css = /^src\/.*\.css$/;
const typed =
  /\.[cm]?tsx?$|^(?:tsconfig\.json|next\.config\.js|package\.json)$/;

// Compare contents so staging files or asking a question doesn't trigger lint.
function snapshot() {
  const status = execFileSync(
    "git",
    ["status", "--porcelain=v1", "-z", "--untracked-files=all", "--no-renames"],
    { encoding: "utf8" },
  );
  const files = {};
  for (const entry of status.split("\0")) {
    const file = entry.slice(3);
    if (!script.test(file) && !css.test(file) && !typed.test(file)) continue;
    const stat = lstatSync(file, { throwIfNoEntry: false });
    if (!stat) files[file] = null;
    else if (stat.isFile()) files[file] = hash("sha256", readFileSync(file));
  }
  return files;
}

if (event.hook_event_name === "UserPromptSubmit") {
  mkdirSync(cache, { recursive: true });
  writeFileSync(
    state,
    JSON.stringify({ turn: event.turn_id, files: snapshot() }),
  );
  process.exit(0);
}

if (!existsSync(state)) process.exit(0);
const before = JSON.parse(readFileSync(state, "utf8"));
if (before.turn !== event.turn_id) process.exit(0);
const after = snapshot();
const changed = Object.keys(after).filter(
  (file) => before.files[file] !== after[file],
);
const scripts = changed.filter((file) => after[file] && script.test(file));
const styles = changed.filter((file) => after[file] && css.test(file));

const failures = [];
function check(command, ...args) {
  const result = spawnSync(command, args, { encoding: "utf8" });
  if (result.status === 0) return;
  const output = result.error?.message || result.stdout + result.stderr;
  failures.push(output.trim().slice(0, 1000) || `${command} failed`);
}

if (scripts.length)
  check("node_modules/.bin/eslint", "--max-warnings=0", "--", ...scripts);
if (styles.length) check("node_modules/.bin/stylelint", ...styles);
if (changed.some((file) => typed.test(file))) check("pnpm", "type-check");

if (failures.length && !event.stop_hook_active) {
  console.log(
    JSON.stringify({
      decision: "block",
      reason:
        "Fix check failures caused by this turn's edits. Leave unrelated user changes alone.\n" +
        failures.join("\n"),
    }),
  );
} else {
  unlinkSync(state);
  if (failures.length)
    console.log(JSON.stringify({ systemMessage: failures.join("\n") }));
}
