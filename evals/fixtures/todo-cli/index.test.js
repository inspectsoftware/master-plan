import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

const todo = (file, ...args) =>
  execFileSync(process.execPath, [join(import.meta.dirname, "index.js"), ...args], {
    env: { ...process.env, TODO_FILE: file },
    encoding: "utf8",
  });

test("add, done and list share one file", () => {
  const file = join(mkdtempSync(join(tmpdir(), "todo-")), "todos.json");
  todo(file, "add", "buy", "milk");
  todo(file, "done", "1");
  assert.equal(todo(file, "list"), "1 [x] buy milk\n");
});
