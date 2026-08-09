import { env } from "cloudflare:workers";

export type ArticleRecord = {
  id: string;
  owner_id: string;
  title: string;
  idea: string;
  audience: string;
  goal: string;
  tone: string;
  length_target: string;
  status: string;
  outline_json: string;
  content: string;
  revision: number;
  created_at: string;
  updated_at: string;
};

export type ArticleUpdate = Partial<Pick<ArticleRecord,
  "title" | "idea" | "audience" | "goal" | "tone" | "length_target" | "status" | "outline_json" | "content"
>>;

let schemaReady: Promise<void> | null = null;

function getD1(): D1Database {
  if (!env.DB) throw new Error("Cloudflare D1 binding `DB` is unavailable");
  return env.DB;
}

export async function ensureArticleSchema() {
  if (schemaReady) return schemaReady;
  const db = getD1();
  schemaReady = (async () => {
    await db.batch([
      db.prepare(`CREATE TABLE IF NOT EXISTS articles (
        id TEXT PRIMARY KEY NOT NULL,
        owner_id TEXT NOT NULL DEFAULT 'local-preview',
        title TEXT NOT NULL,
        idea TEXT NOT NULL DEFAULT '',
        audience TEXT NOT NULL DEFAULT '',
        goal TEXT NOT NULL DEFAULT '',
        tone TEXT NOT NULL DEFAULT '',
        length_target TEXT NOT NULL DEFAULT '2,000–3,000 字',
        status TEXT NOT NULL DEFAULT 'idea',
        outline_json TEXT NOT NULL DEFAULT '[]',
        content TEXT NOT NULL DEFAULT '',
        revision INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      )`),
      db.prepare(`CREATE TABLE IF NOT EXISTS article_versions (
        id TEXT PRIMARY KEY NOT NULL,
        article_id TEXT NOT NULL,
        label TEXT NOT NULL,
        title TEXT NOT NULL,
        outline_json TEXT NOT NULL,
        content TEXT NOT NULL,
        revision INTEGER NOT NULL,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (article_id) REFERENCES articles(id) ON DELETE CASCADE
      )`),
      db.prepare("CREATE INDEX IF NOT EXISTS idx_articles_owner_updated ON articles(owner_id, updated_at)"),
      db.prepare("CREATE INDEX IF NOT EXISTS idx_articles_status_updated ON articles(status, updated_at)"),
      db.prepare("CREATE INDEX IF NOT EXISTS idx_article_versions_article_created ON article_versions(article_id, created_at)"),
      db.prepare("PRAGMA optimize"),
    ]);
    const columns = await db.prepare("PRAGMA table_info(articles)").all<{ name: string }>();
    if (!columns.results.some((column) => column.name === "length_target")) {
      await db.prepare("ALTER TABLE articles ADD COLUMN length_target TEXT NOT NULL DEFAULT '2,000–3,000 字'").run();
    }
  })().catch((error) => {
    schemaReady = null;
    throw error;
  });
  return schemaReady;
}

export async function listArticles(ownerId = "local-preview") {
  await ensureArticleSchema();
  const result = await getD1()
    .prepare("SELECT * FROM articles WHERE owner_id = ? ORDER BY updated_at DESC LIMIT 30")
    .bind(ownerId)
    .all<ArticleRecord>();
  return result.results;
}

export async function getArticle(id: string) {
  await ensureArticleSchema();
  return getD1().prepare("SELECT * FROM articles WHERE id = ?").bind(id).first<ArticleRecord>();
}

export async function createArticle(input: Partial<ArticleRecord>) {
  await ensureArticleSchema();
  const id = crypto.randomUUID();
  await getD1().prepare(`INSERT INTO articles (
    id, owner_id, title, idea, audience, goal, tone, length_target, status, outline_json, content
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind(
      id,
      input.owner_id ?? "local-preview",
      input.title?.trim() || "未命名文章",
      input.idea ?? "",
      input.audience ?? "",
      input.goal ?? "",
      input.tone ?? "",
      input.length_target ?? "2,000–3,000 字",
      input.status ?? "idea",
      input.outline_json ?? "[]",
      input.content ?? "",
    )
    .run();
  return getArticle(id);
}

const updateColumns: Record<keyof ArticleUpdate, string> = {
  title: "title",
  idea: "idea",
  audience: "audience",
  goal: "goal",
  tone: "tone",
  length_target: "length_target",
  status: "status",
  outline_json: "outline_json",
  content: "content",
};

export async function updateArticle(id: string, update: ArticleUpdate) {
  await ensureArticleSchema();
  const entries = Object.entries(update).filter(([key, value]) => key in updateColumns && typeof value === "string") as [keyof ArticleUpdate, string][];
  if (entries.length === 0) return getArticle(id);
  const setters = entries.map(([key]) => `${updateColumns[key]} = ?`);
  const values = entries.map(([, value]) => value);
  await getD1().prepare(`UPDATE articles SET ${setters.join(", ")}, revision = revision + 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?`)
    .bind(...values, id)
    .run();
  return getArticle(id);
}

export async function createArticleVersion(articleId: string, label?: string) {
  await ensureArticleSchema();
  const article = await getArticle(articleId);
  if (!article) return null;
  const id = crypto.randomUUID();
  await getD1().prepare(`INSERT INTO article_versions (
    id, article_id, label, title, outline_json, content, revision
  ) VALUES (?, ?, ?, ?, ?, ?, ?)`)
    .bind(id, article.id, label?.trim() || `V${article.revision}`, article.title, article.outline_json, article.content, article.revision)
    .run();
  return getD1().prepare("SELECT * FROM article_versions WHERE id = ?").bind(id).first();
}

export async function listArticleVersions(articleId: string) {
  await ensureArticleSchema();
  const result = await getD1().prepare("SELECT * FROM article_versions WHERE article_id = ? ORDER BY created_at DESC LIMIT 30")
    .bind(articleId)
    .all();
  return result.results;
}
