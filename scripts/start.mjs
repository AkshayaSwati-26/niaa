import { cpSync, existsSync, mkdirSync } from "node:fs";
import { spawn } from "node:child_process";
import { resolve } from "node:path";

const root = process.cwd();
const standalone = resolve(root, ".next/standalone");
if (!existsSync(resolve(standalone, "server.js"))) {
  console.error("Production standalone server is missing. Run npm run build first.");
  process.exit(1);
}
for (const [from, to] of [[".next/static", ".next/standalone/.next/static"], ["public", ".next/standalone/public"]]) {
  const source = resolve(root, from);
  if (existsSync(source)) {
    mkdirSync(resolve(root, to), { recursive: true });
    cpSync(source, resolve(root, to), { recursive: true, force: true });
  }
}
const child = spawn(process.execPath, [resolve(standalone, "server.js")], { stdio: "inherit", env: process.env, cwd: standalone });
child.on("exit", code => process.exit(code ?? 0));
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => child.kill(signal));
