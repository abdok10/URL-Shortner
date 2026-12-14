import Database from "better-sqlite3";
import { mkdir, readdir, unlink } from "node:fs/promises";
import { join } from "node:path";

const dir = process.env.BACKUP_DIR || "./backups";
const stamp = new Date().toISOString().slice(0, 16).replace("T", "-").replace(":", "");
const target = join(dir, `url-${stamp}.db`);
await mkdir(dir, { recursive: true });
const db = new Database(process.env.DATABASE_PATH || "./data/url.db", {
  readonly: true,
});
try {
  await db.backup(target);
} finally {
  db.close();
}
console.log("Saved", target);

const backups = (await readdir(dir, { withFileTypes: true }))
  .filter(entry => entry.isFile() && /^url-\d{4}-\d{2}-\d{2}-\d{4}\.db$/.test(entry.name))
  .map(entry => entry.name)
  .sort()
  .reverse();
for (const name of backups.slice(14)) {
  await unlink(join(dir, name));
}
