type AiOperation = "test" | "ideate" | "outline" | "draft" | "rewrite" | "review";

type ProviderConfig = {
  id?: string;
  name?: string;
  baseUrl?: string;
  model?: string;
  apiKey?: string;
};

type AiRequest = {
  operation?: AiOperation;
  scope?: string;
  instruction?: string;
  articleId?: string;
  context?: Record<string, unknown>;
  provider?: ProviderConfig;
};

type AiChange = { type: "add" | "remove"; value: string };
type AiIdea = { title: string; angle: string; type: string; hook: string; score: number; tag: string };
type AiDraft = { title: string; deck: string; sections: Array<{ heading: string; body: string }> };
type AiIssue = { severity: string; title: string; evidence: string; suggestion: string };
type AiOutlineSection = { heading: string; summary: string };

const knownProviders: Record<string, { baseUrl: string; name: string }> = {
  openai: { baseUrl: "https://api.openai.com/v1", name: "OpenAI" },
  deepseek: { baseUrl: "https://api.deepseek.com", name: "DeepSeek" },
  moonshot: { baseUrl: "https://api.moonshot.cn/v1", name: "Moonshot" },
};

function providerEndpoint(provider: ProviderConfig) {
  const preset = provider.id ? knownProviders[provider.id] : undefined;
  const base = (provider.baseUrl?.trim() || preset?.baseUrl || "").replace(/\/+$/, "");
  if (!base) throw new Error("请填写 API 地址");
  const url = new URL(base);
  if (url.protocol !== "https:") throw new Error("API 地址必须使用 HTTPS");
  const host = url.hostname.toLowerCase();
  const privateIpv4 = /^(10\.|127\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/;
  if (host === "localhost" || host === "::1" || host.endsWith(".local") || privateIpv4.test(host)) {
    throw new Error("不允许访问本地或内网 API 地址");
  }
  return `${base}/chat/completions`;
}

function promptFor(payload: AiRequest) {
  const context = JSON.stringify(payload.context ?? {}, null, 2).slice(0, 18_000);
  const operation = payload.operation ?? "rewrite";
  const requirements: Record<AiOperation, string> = {
    test: '只输出 {"summary":"连接成功","changes":[]}',
    ideate: "基于用户想法生成 3 个显著不同的公众号选题。标题不夸大，评分只表示内容可展开度。",
    outline: "生成或调整大纲逻辑。outline 必须是修改后的完整大纲；调整时另用 remove/add 列出结构变更。",
    draft: "基于 Brief 和大纲生成可编辑的中文初稿。不虚构数据，每节使用完整段落。",
    rewrite: "按用户要求改写指定范围。使用 remove/add 列出原文与建议文本。",
    review: "体检全文，只输出有明确证据且可操作的问题，不使用伪精确评分。",
  };
  const formats: Record<AiOperation, string> = {
    test: '{"summary":"连接成功","changes":[]}',
    ideate: '{"summary":"生成说明","ideas":[{"title":"标题","angle":"内容角度","type":"文章类型","hook":"核心钩子","score":88,"tag":"方向标签"}]}',
    outline: '{"summary":"大纲说明","outline":[{"heading":"章节标题","summary":"本节要点"}],"changes":[{"type":"remove","value":"原章节"},{"type":"add","value":"新章节"}]}',
    draft: '{"summary":"初稿说明","draft":{"title":"文章标题","deck":"导语","sections":[{"heading":"章节标题","body":"章节正文"}]}}',
    rewrite: '{"summary":"修改说明","changes":[{"type":"remove","value":"原文"},{"type":"add","value":"建议文本"}]}',
    review: '{"summary":"体检总结","issues":[{"severity":"important","title":"问题","evidence":"原文证据","suggestion":"可执行建议"}]}',
  };
  return [
    "你是文炼 WenLian 的中文内容编辑。",
    "保留用户核心观点，不虚构数据、来源或案例。",
    `操作：${operation}`,
    `作用范围：${payload.scope ?? "当前章节"}`,
    `用户要求：${payload.instruction?.trim() || "请优化当前内容"}`,
    `文章上下文：${context}`,
    `任务要求：${requirements[operation]}`,
    "只输出 JSON，不要 Markdown 代码块。格式必须为：",
    formats[operation],
  ].join("\n");
}

function parseModelResult(content: string) {
  const start = content.indexOf("{");
  const end = content.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("模型未返回可用的 JSON");
  const value = JSON.parse(content.slice(start, end + 1)) as Record<string, unknown>;
  const summary = typeof value.summary === "string" ? value.summary.slice(0, 1_500) : "模型已返回修改建议。";
  const changes = Array.isArray(value.changes) ? value.changes
    .filter((item): item is AiChange => Boolean(item) && typeof item === "object" && ((item as AiChange).type === "add" || (item as AiChange).type === "remove") && typeof (item as AiChange).value === "string")
    .slice(0, 20)
    .map((item) => ({ type: item.type, value: item.value.slice(0, 8_000) })) : [];
  const ideas = Array.isArray(value.ideas) ? value.ideas
    .filter((item) => Boolean(item) && typeof item === "object")
    .slice(0, 6)
    .map((item) => {
      const idea = item as Partial<AiIdea>;
      return {
        title: String(idea.title ?? "").slice(0, 160),
        angle: String(idea.angle ?? "").slice(0, 600),
        type: String(idea.type ?? "观点文章").slice(0, 40),
        hook: String(idea.hook ?? "核心观点").slice(0, 40),
        score: Math.max(0, Math.min(100, Number(idea.score) || 80)),
        tag: String(idea.tag ?? "新方向").slice(0, 30),
      };
    }).filter((idea) => idea.title && idea.angle) : [];
  const rawDraft = value.draft && typeof value.draft === "object" ? value.draft as Partial<AiDraft> : null;
  const draft = rawDraft ? {
    title: String(rawDraft.title ?? "未命名文章").slice(0, 180),
    deck: String(rawDraft.deck ?? "").slice(0, 1_000),
    sections: Array.isArray(rawDraft.sections) ? rawDraft.sections.slice(0, 12).map((section) => ({
      heading: String(section?.heading ?? "新章节").slice(0, 160),
      body: String(section?.body ?? "").slice(0, 10_000),
    })).filter((section) => section.body) : [],
  } : undefined;
  const issues = Array.isArray(value.issues) ? value.issues.slice(0, 12).map((item) => {
    const issue = item as Partial<AiIssue>;
    return {
      severity: String(issue.severity ?? "suggestion").slice(0, 30),
      title: String(issue.title ?? "内容建议").slice(0, 160),
      evidence: String(issue.evidence ?? "").slice(0, 1_500),
      suggestion: String(issue.suggestion ?? "").slice(0, 1_500),
    };
  }) : [];
  const outline = Array.isArray(value.outline) ? value.outline.slice(0, 12).map((item) => {
    const section = item as Partial<AiOutlineSection>;
    return {
      heading: String(section.heading ?? "").slice(0, 160),
      summary: String(section.summary ?? "").slice(0, 1_000),
    };
  }).filter((section) => section.heading && section.summary) : [];
  return { summary, changes, ideas, draft, issues, outline };
}

async function callProvider(payload: AiRequest, provider: ProviderConfig) {
  const apiKey = provider.apiKey?.trim();
  const model = provider.model?.trim();
  if (!apiKey || apiKey.length > 1_000) throw new Error("请填写有效的 API Key");
  if (!model || model.length > 200) throw new Error("请填写模型名称");
  const endpoint = providerEndpoint(provider);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45_000);
  try {
    const isTest = payload.operation === "test";
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "authorization": `Bearer ${apiKey}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: isTest ? "你是服务连接测试助手。" : "你是专业的中文内容编辑。" },
          { role: "user", content: isTest ? '只输出 JSON：{"summary":"连接成功","changes":[]}' : promptFor(payload) },
        ],
      }),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`服务商返回 ${response.status}`);
    const body = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
    const content = body.choices?.[0]?.message?.content;
    if (!content) throw new Error("服务商未返回内容");
    const result = parseModelResult(content);
    return {
      provider: provider.name?.trim() || knownProviders[provider.id ?? ""]?.name || "Custom",
      operation: payload.operation,
      scope: payload.scope,
      ...result,
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function POST(request: Request) {
  try {
    const payload = await request.json() as AiRequest;
    const operations: AiOperation[] = ["test", "ideate", "outline", "draft", "rewrite", "review"];
    if (!payload.operation || !operations.includes(payload.operation)) {
      return Response.json({ error: "不支持的 AI 操作" }, { status: 400 });
    }
    if (!payload.provider?.apiKey) {
      return Response.json({ code: "AI_PROVIDER_REQUIRED", error: "请先在网页右上角配置 AI 服务商" }, { status: 412 });
    }
    return Response.json(await callProvider(payload, payload.provider));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected error";
    return Response.json({ error: message }, { status: 400 });
  }
}
