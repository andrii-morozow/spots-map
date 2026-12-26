import { spawnSync } from "node:child_process";
import { lstatSync, readFileSync, realpathSync } from "node:fs";
import { resolve, sep } from "node:path";

const { cwd, tool_input } = JSON.parse(readFileSync(0, "utf8"));
const root = resolve(import.meta.dirname, "..");
const files = new Set();

for (const line of tool_input.command.split(/\r?\n/)) {
  const header = /^\*\*\* (?:Add File|Update File|Move to): (.+)$/.exec(line);
  if (!header) continue;
  const file = resolve(cwd, header[1]);
  if (!file.startsWith(root + sep) || file.startsWith(root + "/.git/"))
    continue;
  if (!lstatSync(file, { throwIfNoEntry: false })?.isFile()) continue;
  if (realpathSync(file) === file) files.add(file);
}

if (files.size) {
  const result = spawnSync(
    "node_modules/.bin/prettier",
    ["--write", "--ignore-unknown", "--", ...files],
    { cwd: root, encoding: "utf8" },
  );
  if (result.status !== 0) {
    const error = result.error?.message || result.stderr || "Prettier failed";
    console.log(JSON.stringify({ systemMessage: error.slice(0, 800) }));
  }
}
