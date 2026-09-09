import { createServer } from "node:http";

import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { connectDatabase } from "./db/client.js";
import { logger } from "./lib/logger.js";
import { createMongoNoteRepository } from "./notes/repository.js";
import { createMongoActivityRepository } from "./activities/repository.js";
import { createMongoCompanyRepository } from "./companies/repository.js";
import { createMongoContactRepository } from "./contacts/repository.js";
import { createMongoDealRepository } from "./deals/repository.js";

const database = await connectDatabase(env.MONGO_URL);
const app = createApp({
  notes: createMongoNoteRepository(database.notes), activities: createMongoActivityRepository(database.activities),
  companies: createMongoCompanyRepository(database.companies), contacts: createMongoContactRepository(database.contacts),
  deals: createMongoDealRepository(database.deals), pingDatabase: database.ping,
});
const server = createServer(app);

server.listen(env.PORT, "0.0.0.0", () => {
  logger.info({ port: env.PORT }, "api listening");
});

let closing = false;
async function shutdown(signal: string) {
  if (closing) return;
  closing = true;
  logger.info({ signal }, "api shutting down");
  const forced = setTimeout(() => process.exit(1), 10_000);
  forced.unref();
  server.close(async (error) => {
    await database.close();
    clearTimeout(forced);
    if (error) {
      logger.error({ error }, "api shutdown failed");
      process.exitCode = 1;
    }
  });
}

process.once("SIGTERM", () => void shutdown("SIGTERM"));
process.once("SIGINT", () => void shutdown("SIGINT"));
