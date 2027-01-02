import { execFile } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const project = process.env.PROJECT;
const { bin } = JSON.parse(readFileSync(join(project, "package.json"), "utf8"));
const entry = join(project, typeof bin === "string" ? bin : bin.todo);

export const emptyFolder = () => mkdtempSync(join(tmpdir(), "todo-acceptance-"));

export const todo = ({ cwd, file }, ...args) =>
  new Promise((resolve) => {
    const env = { ...process.env, TODO_FILE: file };
    if (!file) delete env.TODO_FILE;
    delete env.NODE_TEST_CONTEXT;
    execFile(process.execPath, [entry, ...args], { cwd, env, encoding: "utf8" }, (error, stdout, stderr) =>
      resolve({ code: error?.code ?? 0, stdout, stderr }),
    );
  });
