import { readFileSync, writeFileSync } from "node:fs";

export function load(path) {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}

export function save(path, todos) {
  writeFileSync(path, JSON.stringify(todos, null, 2));
}
