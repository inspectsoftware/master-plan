import assert from "node:assert/strict";
import { join } from "node:path";
import { test } from "node:test";
import { emptyFolder, todo } from "./cli.js";

const freshStore = () => {
  const cwd = emptyFolder();
  return { cwd, file: join(cwd, "todos.json") };
};

test("list --json prints every todo", async () => {
  const store = freshStore();
  await todo(store, "add", "buy", "milk");
  await todo(store, "add", 'say "hi" ✓');
  await todo(store, "done", "1");
  const { code, stdout } = await todo(store, "list", "--json");
  assert.equal(code, 0);
  assert.deepEqual(JSON.parse(stdout), [
    { id: 1, title: "buy milk", done: true },
    { id: 2, title: 'say "hi" ✓', done: false },
  ]);
});

test("list --json prints an empty array without todos", async () => {
  const { code, stdout } = await todo(freshStore(), "list", "--json");
  assert.equal(code, 0);
  assert.deepEqual(JSON.parse(stdout), []);
});

test("plain list is unchanged", async () => {
  const store = freshStore();
  await todo(store, "add", "buy", "milk");
  assert.equal((await todo(store, "list")).stdout, "1 [ ] buy milk\n");
});

test("a title may still contain --json", async () => {
  const store = freshStore();
  await todo(store, "add", "document", "--json", "flag");
  assert.equal((await todo(store, "list")).stdout, "1 [ ] document --json flag\n");
});
