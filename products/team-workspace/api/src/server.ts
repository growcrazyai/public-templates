import { createServer } from "node:http";

import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { connectDatabase } from "./db/client.js";
import { logger } from "./lib/logger.js";
import { createMongoLiveRepository } from "./live/repository.js";
import { createLiveService } from "./live/service.js";
import { attachLiveWebSocket } from "./live/socket.js";
import { createMongoNoteRepository } from "./notes/repository.js";

const database = await connectDatabase(env.MONGO_URL);
const live = createLiveService(createMongoLiveRepository({ users: database.liveUsers, projects: database.projects, sharedNotes: database.sharedNotes }));
const app = createApp({ notes: createMongoNoteRepository(database.notes), live, pingDatabase: database.ping });
const server = createServer(app);
const socketServer = attachLiveWebSocket(server, live);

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
  for (const socket of socketServer.clients) socket.close(1001, "Server shutting down");
  socketServer.close();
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
