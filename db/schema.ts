import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const articles = sqliteTable(
  "articles",
  {
    id: text("id").primaryKey(),
    ownerId: text("owner_id").notNull().default("local-preview"),
    title: text("title").notNull(),
    idea: text("idea").notNull().default(""),
    audience: text("audience").notNull().default(""),
    goal: text("goal").notNull().default(""),
    tone: text("tone").notNull().default(""),
    lengthTarget: text("length_target").notNull().default("2,000–3,000 字"),
    status: text("status").notNull().default("idea"),
    outlineJson: text("outline_json").notNull().default("[]"),
    content: text("content").notNull().default(""),
    revision: integer("revision").notNull().default(1),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("idx_articles_owner_updated").on(table.ownerId, table.updatedAt),
    index("idx_articles_status_updated").on(table.status, table.updatedAt),
  ],
);

export const articleVersions = sqliteTable(
  "article_versions",
  {
    id: text("id").primaryKey(),
    articleId: text("article_id").notNull().references(() => articles.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    title: text("title").notNull(),
    outlineJson: text("outline_json").notNull(),
    content: text("content").notNull(),
    revision: integer("revision").notNull(),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [index("idx_article_versions_article_created").on(table.articleId, table.createdAt)],
);

export type Article = typeof articles.$inferSelect;
export type ArticleVersion = typeof articleVersions.$inferSelect;
