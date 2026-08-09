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

const knownProviders: Record<string, { baseUrl: string; name: string }> = {
  openai: { baseUrl: "https://api.openai.com/v1", name: "OpenAI" },
  deepseek: { baseUrl: "https://api.deepseek.com", name: "DeepSeek" },
  moonshot: { baseUrl: "https://api.moonshot.cn/v1", name: "Moonshot" },
};

function buildDevelopmentResponse(payload: AiRequest) {
  const instruction = payload.instruction?.trim() || "请优化当前内容";
  if (payload.operation === "outline") {
    return {
      provider: "development-adapter",
      operation: "outline",
      scope: payload.scope ?? "整个大纲",
      summary: "已把抽象章节拆成“入口变化”和“能力调用”两层，逻辑更递进。",
      changes: [
        { type: "remove", value: "03 软件从“产品”变成“能力”" },
        { type: "add", value: "03 Agent 如何夺走软件入口" },
        { type: "add", value: "04 软件为什么会变成可调用能力" },
      ] satisfies AiChange[],
      instruction,
    };
  }
  if (payload.operation === "rewrite") {
    return {
      provider: "development-adapter",
      operation: "rewrite",
      scope: payload.scope ?? "当前章节",
      summary: "已用报销场景补足细节，不新增未验证数据。",
      changes: [
        { type: "remove", value: "当 Agent 成为中间层，软件不再需要把每一种能力都包装成复杂页面。" },
        { type: "add", value: "过去，员工需要打开报销软件、找到表单，再逐项填写。当 Agent 成为入口，用户只需要说出意图。" },
      ] satisfies AiChange[],
      instruction,
    };
  }
  return {
    provider: "development-adapter",
    operation: payload.operation ?? "review",
    scope: payload.scope ?? "整篇文章",
    summary: "开发适配器已接收请求，请在右上角的 AI 设置中配置真实服务商。",
    changes: [] as AiChange[],
    instruction,
  };
}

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
  return [
    "你是文炼 WenLian 的中文内容编辑。",
    "保留用户核心观点，不虚构数据、来源或案例。",
    `操作：${payload.operation ?? "rewrite"}`,
    `作用范围：${payload.scope ?? "当前章节"}`,
    `用户要求：${payload.instruction?.trim() || "请优化当前内容"}`,
    `文章上下文：${context}`,
    "只输出 JSON，不要 Markdown 代码块。格式必须为：",
    '{"summary":"修改说明","changes":[{"type":"remove","value":"原文"},{"type":"add","value":"建议文本"}]}',
  ].join("\n");
}

function parseModelResult(content: string): { summary: string; changes: AiChange[] } {
  const start = content.indexOf("{");
  const end = content.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("模型未返回可用的 JSON");
  const value = JSON.parse(content.slice(start, end + 1)) as { summary?: unknown; changes?: unknown };
  const summary = typeof value.summary === "string" ? value.summary.slice(0, 1_500) : "模型已返回修改建议。";
  const changes = Array.isArray(value.changes) ? value.changes
    .filter((item): item is AiChange => Boolean(item) && typeof item === "object" && ((item as AiChange).type === "add" || (item as AiChange).type === "remove") && typeof (item as AiChange).value === "string")
    .slice(0, 20)
    .map((item) => ({ type: item.type, value: item.value.slice(0, 8_000) })) : [];
  return { summary, changes };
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
    if (!payload.provider?.apiKey) return Response.json(buildDevelopmentResponse(payload));
    return Response.json(await callProvider(payload, payload.provider));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected error";
    return Response.json({ error: message }, { status: 400 });
  }
}
