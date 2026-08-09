import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

async function callAiWithoutProvider() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("ai-test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);
  return worker.fetch(
    new Request("http://localhost/api/ai", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ operation: "ideate", instruction: "test" }),
    }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

test("server-renders the WenLian workbench", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<title>.*文炼 WenLian.*<\/title>/i);
  assert.match(html, /从一个模糊的想法开始/);
  assert.match(html, /创意/);
  assert.match(html, /大纲/);
  assert.match(html, /写作/);
  assert.match(html, /优化/);
  assert.match(html, /AI 设置/);
  assert.match(html, /aria-label="目标读者"/);
  assert.match(html, /aria-label="内容目标"/);
  assert.match(html, /aria-label="文章语气"/);
  assert.match(html, /aria-label="预计长度"/);
  assert.doesNotMatch(html, /codex-preview|Your site is taking shape/i);
});

test("ships durable article and AI API routes", async () => {
  const [hosting, schema, aiRoute, articleRoute] = await Promise.all([
    readFile(new URL("../.openai/hosting.json", import.meta.url), "utf8"),
    readFile(new URL("../db/schema.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/ai/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/articles/route.ts", import.meta.url), "utf8"),
  ]);

  assert.match(hosting, /"d1"\s*:\s*"DB"/);
  assert.match(schema, /articleVersions/);
  assert.match(schema, /lengthTarget/);
  assert.match(schema, /idx_articles_owner_updated/);
  assert.match(aiRoute, /AI_PROVIDER_REQUIRED/);
  assert.match(aiRoute, /ideate/);
  assert.match(aiRoute, /draft/);
  assert.match(aiRoute, /review/);
  assert.match(aiRoute, /chat\/completions/);
  assert.match(aiRoute, /API 地址必须使用 HTTPS/);
  assert.match(articleRoute, /createArticle/);
  await access(new URL("../drizzle/0000_moaning_shen.sql", import.meta.url));
  await access(new URL("../drizzle/0001_majestic_gertrude_yorkes.sql", import.meta.url));
});

test("blocks AI work until a provider is configured", async () => {
  const response = await callAiWithoutProvider();
  assert.equal(response.status, 412);
  const payload = await response.json();
  assert.equal(payload.code, "AI_PROVIDER_REQUIRED");
});

test("keeps the desktop writing canvas independently scrollable", async () => {
  const css = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");
  assert.match(css, /\.editor-stage\s*\{[^}]*min-height:\s*0;[^}]*overflow:\s*hidden;/s);
  assert.match(css, /\.paper-wrap\s*\{[^}]*min-height:\s*0;[^}]*overflow-y:\s*auto;/s);
});

test("shows progress feedback for writing quick actions", async () => {
  const [page, css] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);
  assert.match(page, /AI 正在\{aiAction\}/);
  assert.match(page, /aria-busy=\{Boolean\(aiAction\)\}/);
  assert.match(page, /已生成，请查看正文 Diff/);
  assert.match(css, /\.operation-feedback/);
});

test("connects the editor back button to the persisted project list", async () => {
  const page = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  assert.match(page, /aria-label="返回项目" onClick=\{\(\) => setWorkspaceMode\("projects"\)\}/);
  assert.match(page, /className="project-grid"/);
  assert.match(page, /fetch\(`\/api\/articles\/\$\{project\.id\}`\)/);
  assert.match(page, /＋ 新建文章/);
});
