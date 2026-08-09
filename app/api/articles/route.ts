import { createArticle, listArticles } from "../../../db/articles";

function message(error: unknown) {
  return error instanceof Error ? error.message : "Unexpected error";
}

export async function GET() {
  try {
    return Response.json({ articles: await listArticles() });
  } catch (error) {
    return Response.json({ error: message(error) }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const payload = await request.json() as Record<string, unknown>;
    const article = await createArticle({
      title: typeof payload.title === "string" ? payload.title : "AI Agent 不会杀死 SaaS",
      idea: typeof payload.idea === "string" ? payload.idea : "",
      audience: typeof payload.audience === "string" ? payload.audience : "产品经理 / 创业者",
      goal: typeof payload.goal === "string" ? payload.goal : "建立认知 · 引发讨论",
      tone: typeof payload.tone === "string" ? payload.tone : "理性 · 有观点",
      length_target: typeof payload.length_target === "string" ? payload.length_target : "2,000–3,000 字",
      status: "idea",
      outline_json: typeof payload.outline_json === "string" ? payload.outline_json : "[]",
      content: typeof payload.content === "string" ? payload.content : "",
    });
    return Response.json({ article }, { status: 201 });
  } catch (error) {
    return Response.json({ error: message(error) }, { status: 500 });
  }
}
