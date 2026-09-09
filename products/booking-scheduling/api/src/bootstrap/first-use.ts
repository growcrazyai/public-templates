import { randomUUID } from "node:crypto";

import { MongoClient, type Db } from "mongodb";
import { z } from "zod";

const controlName = "_sdlc_bootstrap";
const protocol = "sdlc-first-use-v1";
const recordSchema = z.object({
  _id: z.literal("application"),
  protocol: z.literal(protocol),
  state: z.enum(["initializing", "ready"]),
  owner_nonce: z.string().min(1),
}).strict();
type FirstUseRecord = z.infer<typeof recordSchema>;

export function ownedDatabase(uri: string): string {
  let parsed: URL;
  try {
    parsed = new URL(uri);
  } catch {
    throw new Error("bootstrap-scope-unproven");
  }
  const database = parsed.pathname.slice(1);
  if (
    parsed.protocol !== "mongodb:" ||
    !["127.0.0.1", "localhost", "[::1]"].includes(parsed.hostname) ||
    !/^[a-zA-Z][a-zA-Z0-9_-]*$/.test(database) ||
    ["admin", "config", "local"].includes(database) ||
    parsed.search || parsed.hash
  ) throw new Error("bootstrap-scope-unproven");
  return database;
}

async function inventory(database: Db): Promise<string[]> {
  try {
    return (await database.listCollections({}, { nameOnly: true }).toArray()).map((entry) => entry.name);
  } catch {
    throw new Error("bootstrap-inventory-unavailable");
  }
}

async function standing(database: Db): Promise<FirstUseRecord | undefined> {
  const names = await inventory(database);
  if (!names.includes(controlName)) return undefined;
  const records = await database.collection<FirstUseRecord>(controlName).find({}).limit(2).toArray();
  if (records.length !== 1) throw new Error("bootstrap-incomplete");
  const record = recordSchema.safeParse(records[0]);
  if (!record.success) throw new Error("bootstrap-incomplete");
  return record.data;
}

async function verifySchema(database: Db, seeded: boolean): Promise<void> {
  const names = await inventory(database);
  if (!names.includes("notes")) throw new Error("bootstrap-schema-incompatible");
  const indexes = new Set((await database.collection("notes").listIndexes().toArray()).map((entry) => entry.name));
  for (const name of ["notes_search", "notes_updated", "notes_title"]) {
    if (!indexes.has(name)) throw new Error("bootstrap-schema-incompatible");
  }
  if (seeded && await database.collection("notes").countDocuments({}, { limit: 1 }) === 0) {
    throw new Error("bootstrap-seed-unproven");
  }
}

export async function initializeDatabase(uri: string, seed: () => Promise<void>): Promise<void> {
  const name = ownedDatabase(uri);
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 1000, connectTimeoutMS: 1000 });
  const deadline = Date.now() + 30_000;
  try {
    for (;;) {
      try {
        await client.connect();
        await client.db(name).command({ ping: 1 });
        break;
      } catch {
        if (Date.now() >= deadline) throw new Error("bootstrap-database-unavailable");
        await new Promise((resolve) => setTimeout(resolve, 250));
      }
    }
    const database = client.db(name);
    const prior = await standing(database);
    if (prior?.state === "ready") {
      await verifySchema(database, false);
      return;
    }
    if (prior) throw new Error("bootstrap-incomplete");
    if ((await inventory(database)).length !== 0) throw new Error("bootstrap-existing-unmanaged");
    const owner = randomUUID();
    const controls = database.collection<FirstUseRecord>(controlName);
    try {
      await controls.insertOne({ _id: "application", protocol, state: "initializing", owner_nonce: owner }, { writeConcern: { w: "majority", j: true } });
    } catch {
      const observed = await standing(database);
      if (observed?.state === "ready") {
        await verifySchema(database, false);
        return;
      }
      throw new Error("bootstrap-incomplete");
    }
    if ((await inventory(database)).some((collection) => collection !== controlName)) {
      throw new Error("bootstrap-existing-unmanaged");
    }
    await seed();
    await verifySchema(database, true);
    try {
      const result = await controls.updateOne(
        { _id: "application", protocol, state: "initializing", owner_nonce: owner },
        { $set: { state: "ready" } },
        { writeConcern: { w: "majority", j: true } },
      );
      if (result.matchedCount !== 1) throw new Error("bootstrap-incomplete");
    } catch {
      const observed = await standing(database);
      if (observed?.state !== "ready" || observed.owner_nonce !== owner) throw new Error("bootstrap-incomplete");
    }
  } finally {
    await client.close();
  }
}
