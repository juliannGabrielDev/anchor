import { sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const infrastructureProbe = sqliteTable('infrastructure_probe', {
  id: text('id').primaryKey(),
  value: text('value').notNull(),
});
