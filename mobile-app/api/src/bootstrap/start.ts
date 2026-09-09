import { env } from "../config/env.js";

import { initializeDatabase } from "./first-use.js";

await initializeDatabase(env.MONGO_URL, async () => {
  await import("../seed/seed.js");
});
