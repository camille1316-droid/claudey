import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { getDb } from './index';
import { join } from 'path';

const db = getDb();
migrate(db, { migrationsFolder: join(__dirname, 'migrations') });
console.log('Migrations applied successfully');
