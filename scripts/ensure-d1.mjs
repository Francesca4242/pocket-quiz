// Makes sure the D1 database exists in your Cloudflare account and writes its id
// into wrangler.jsonc so `wrangler deploy` can bind it. Safe to run every deploy.
import { execSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const NAME = "pocket-quiz-db";
const run = (cmd) => execSync(cmd, { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });

function findDb() {
  const out = run("npx wrangler d1 list --json");
  const list = JSON.parse(out.slice(out.indexOf("[")));
  return list.find((d) => d.name === NAME);
}

let db = findDb();
if (!db) {
  console.log(`Creating D1 database ${NAME}…`);
  run(`npx wrangler d1 create ${NAME}`);
  db = findDb();
}
if (!db) throw new Error("Could not find or create the D1 database");

const id = db.uuid || db.id;
const cfg = readFileSync("wrangler.jsonc", "utf8").replace(
  /"database_id":\s*"[^"]*"/,
  `"database_id": "${id}"`
);
writeFileSync("wrangler.jsonc", cfg);
console.log(`Using D1 database ${NAME} (${id})`);
