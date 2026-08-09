import { getArticle, updateArticle, type ArticleUpdate } from "../../../../db/articles";

type RouteContext = { params: Promise<{ id: string }> };

function message(error: unknown) {
  return error instanceof Error ? error.message : "Unexpected error";
}

export async function GET(_: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const article = await getArticle(id);
    if (!article) return Response.json({ error: "Article not found" }, { status: 404 });
    return Response.json({ article });
  } catch (error) {
    return Response.json({ error: message(error) }, { status: 500 });
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const payload = await request.json() as Record<string, unknown>;
    const allowed = ["title", "idea", "audience", "goal", "tone", "length_target", "status", "outline_json", "content"] as const;
    const update: ArticleUpdate = {};
    for (const key of allowed) {
      if (typeof payload[key] === "string") update[key] = payload[key] as string;
    }
    const article = await updateArticle(id, update);
    if (!article) return Response.json({ error: "Article not found" }, { status: 404 });
    return Response.json({ article });
  } catch (error) {
    return Response.json({ error: message(error) }, { status: 500 });
  }
}
