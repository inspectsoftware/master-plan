import assert from "node:assert/strict";
import { chmodSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { emptyFolder, todo } from "./cli.js";

const OLD_TODOS = [
  { id: 2, title: "buy milk ✓", done: true },
  { id: 7, title: "it's \"quoted\"; DROP TABLE todos", done: false },
];
const OLD_LIST = "2 [x] buy milk ✓\n7 [ ] it's \"quoted\"; DROP TABLE todos\n";
const ROUNDS = 15;
const PROCESSES = 8;

const oldStore = (name = "todos.json", content = JSON.stringify(OLD_TODOS, null, 2)) => {
  const cwd = emptyFolder();
  const file = join(cwd, name);
  writeFileSync(file, content);
  return { cwd, file };
};

test("todos from the JSON file are listed as before", async () => {
  assert.equal((await todo(oldStore(), "list")).stdout, OLD_LIST);
});

test("todos.json in the working directory is migrated without TODO_FILE", async () => {
  assert.equal((await todo({ cwd: oldStore().cwd }, "list")).stdout, OLD_LIST);
});

test("a TODO_FILE with another name is migrated", async () => {
  assert.equal((await todo(oldStore("work.txt"), "list")).stdout, OLD_LIST);
});

test("add and done work on migrated todos and nothing is imported twice", async () => {
  const store = oldStore();
  assert.equal((await todo(store, "add", "new")).stdout, "added 8\n");
  await todo(store, "done", "7");
  assert.equal((await todo(store, "list")).stdout, `${OLD_LIST.replace("7 [ ]", "7 [x]")}8 [ ] new\n`);
});

test("without any file the list is empty and add starts at 1", async () => {
  const cwd = emptyFolder();
  assert.equal((await todo({ cwd }, "list")).stdout, "");
  assert.equal((await todo({ cwd }, "add", "first")).stdout, "added 1\n");
});

test("a damaged JSON file fails and keeps its content", async () => {
  const store = oldStore("todos.json", '[{"id": 1, "title": "cut o');
  assert.notEqual((await todo(store, "list")).code, 0);
  assert.equal(readFileSync(store.file, "utf8"), '[{"id": 1, "title": "cut o');
});

test("simultaneous first runs all see the migrated todos", async () => {
  for (let round = 0; round < ROUNDS; round += 1) {
    const store = oldStore();
    const lists = await Promise.all(Array.from({ length: PROCESSES }, () => todo(store, "list")));
    for (const { stdout, stderr } of lists) assert.equal(stdout, OLD_LIST, stderr);
  }
});

test("simultaneous first adds lose nothing", async () => {
  for (let round = 0; round < ROUNDS; round += 1) {
    const store = oldStore();
    const added = await Promise.all(Array.from({ length: PROCESSES }, (_, index) => todo(store, "add", `new ${index}`)));
    for (const { code, stderr } of added) assert.equal(code, 0, stderr);
    const lines = (await todo(store, "list")).stdout.trimEnd().split("\n");
    assert.equal(lines.length, OLD_TODOS.length + PROCESSES);
    assert.equal(new Set(lines.map((line) => line.split(" ")[0])).size, lines.length);
  }
});

test("list works while todos are being added", async () => {
  for (let round = 0; round < ROUNDS; round += 1) {
    const store = oldStore();
    const runs = await Promise.all(
      Array.from({ length: PROCESSES * 2 }, (_, index) =>
        index % 2 ? todo(store, "list") : todo(store, "add", `new ${index}`),
      ),
    );
    for (const { code, stderr } of runs) assert.equal(code, 0, stderr);
  }
});

test("a read-only JSON file can still be migrated", async () => {
  const store = oldStore();
  chmodSync(store.file, 0o444);
  assert.equal((await todo(store, "add", "new")).stdout, "added 8\n");
  assert.equal((await todo(store, "list")).stdout, `${OLD_LIST}8 [ ] new\n`);
});
