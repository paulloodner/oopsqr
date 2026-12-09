#!/usr/bin/env node
require("./patch-fs.cjs");

const { spawn } = require("node:child_process");
const path = require("node:path");

const nextBin = path.join(
  path.dirname(require.resolve("next/package.json")),
  "dist",
  "bin",
  "next"
);

const args = process.argv.slice(2);
if (args[0] === "dev" && !args.includes("--webpack")) args.push("--webpack");
if (args[0] === "build" && !args.includes("--webpack")) args.push("--webpack");

// Sonde anti-cold-start interne — STRICTEMENT OPTIONNELLE (opt-in via
// `SELF_PING=true`). Elle ne tourne que sur `npm start`, jamais en dev ni
// pendant le build. Voir scripts/keepalive.mjs et ops/README.md.
if (args[0] === "start" && process.env.SELF_PING === "true") {
  import("./keepalive.mjs")
    .then(({ startSelfPing }) => {
      startSelfPing({ url: process.env.SELF_PING_URL });
      console.log("[keepalive] ping interne activé (SELF_PING=true)");
    })
    .catch((error) => {
      console.warn("[keepalive] impossible de démarrer la sonde :", error);
    });
}

const patch = require.resolve("./patch-fs.cjs");
const child = spawn(
  process.execPath,
  ["--require", patch, nextBin, ...args],
  {
    stdio: "inherit",
    env: process.env,
  }
);

child.on("exit", (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  else process.exit(code ?? 0);
});
