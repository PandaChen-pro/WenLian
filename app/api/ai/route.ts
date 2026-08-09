type AiOperation = "ideate" | "outline" | "draft" | "rewrite" | "review";

type AiRequest = {
  operation?: AiOperation;
  scope?: string;
  instruction?: string;
  articleId?: string;
  context?: Record<string, unknown>;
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
      ],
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
      ],
      instruction,
    };
  }
  return {
    provider: "development-adapter",
    operation: payload.operation ?? "review",
    scope: payload.scope ?? "整篇文章",
    summary: "开发适配器已接收请求，真实模型可在不改变前端协议的情况下接入。",
    changes: [],
    instruction,
  };
}

export async function POST(request: Request) {
  try {
    const payload = await request.json() as AiRequest;
    return Response.json(buildDevelopmentResponse(payload));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected error";
    return Response.json({ error: message }, { status: 400 });
  }
}
