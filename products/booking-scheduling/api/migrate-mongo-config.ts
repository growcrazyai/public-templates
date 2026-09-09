import { env } from "./src/config/env.js";

const migrationConfig = {
  mongodb: { url: env.MONGO_URL },
  migrationsDir: "migrations",
  changelogCollectionName: "migration_changelog",
  migrationFileExtension: ".ts",
  useFileHash: true,
};

export default migrationConfig;
