import { env } from 'cloudflare:workers';
import { type DrizzleD1Database, drizzle } from 'drizzle-orm/d1';
import * as schema from './schema.js';

export type AnchorDb = DrizzleD1Database<typeof schema> & {
  $client: D1Database;
};

export function createDb(d1: D1Database): AnchorDb {
  return drizzle(d1, { schema });
}

export function getDb(): AnchorDb {
  return createDb(env.DB);
}

export { schema };
