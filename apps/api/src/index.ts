import 'dotenv/config';
import { buildApp } from './app';
import { getConfig } from './config';
import { getDb } from './db/index';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { join } from 'path';

async function main() {
  const config = getConfig();

  // Run migrations on startup
  const db = getDb();
  try {
    migrate(db, { migrationsFolder: join(__dirname, 'db/migrations') });
  } catch {
    // Migrations folder may not exist yet in dev without running drizzle-kit
  }

  const app = await buildApp();
  await app.listen({ port: config.PORT, host: config.HOST });
  console.log(`API running at http://${config.HOST}:${config.PORT}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
