#!/usr/bin/env node
import { load, save } from "./store.js";

const path = process.env.TODO_FILE ?? "todos.json";
const [command, ...args] = process.argv.slice(2);
const todos = load(path);

if (command === "add" && args.length > 0) {
  const id = Math.max(0, ...todos.map((todo) => todo.id)) + 1;
  save(path, [...todos, { id, title: args.join(" "), done: false }]);
  console.log(`added ${id}`);
} else if (command === "done" && todos.some((todo) => todo.id === Number(args[0]))) {
  save(path, todos.map((todo) => (todo.id === Number(args[0]) ? { ...todo, done: true } : todo)));
  console.log(`done ${args[0]}`);
} else if (command === "list") {
  for (const todo of todos) console.log(`${todo.id} [${todo.done ? "x" : " "}] ${todo.title}`);
} else {
  console.error("usage: todo add <title> | done <id> | list");
  process.exitCode = 1;
}
