import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(here, "../data");
const dbPath = path.join(dataDir, "db.json");

const initialData = {
  activities: [],
  visitorCount: 0,
  commonEvents: [
    { id: "welcome-event", title: "College Common Events", description: "College-wide celebrations, competitions and important announcements will appear here. Check back for updates." }
  ]
};

export async function readDb() {
  await fs.mkdir(dataDir, { recursive: true });
  try {
    const raw = await fs.readFile(dbPath, "utf8");
    return { ...initialData, ...JSON.parse(raw) };
  } catch {
    await writeDb(initialData);
    return structuredClone(initialData);
  }
}

export async function writeDb(data) {
  await fs.mkdir(dataDir, { recursive: true });
  await fs.writeFile(dbPath, JSON.stringify(data, null, 2), "utf8");
}

export async function updateDb(mutator) {
  const db = await readDb();
  const result = await mutator(db);
  await writeDb(db);
  return result;
}
