import { createArticleVersion, listArticleVersions } from "../../../../../db/articles";

type RouteContext = { params: Promise<{ id: string }> };

function message(error: unknown) {
  return error instanceof Error ? error.message : "Unexpected error";
}

export async function GET(_: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    return Response.json({ versions: await listArticleVersions(id) });
  } catch (error) {
    return Response.json({ error: message(error) }, { status: 500 });
  }
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const payload = await request.json().catch(() => ({})) as { label?: string };
    const version = await createArticleVersion(id, payload.label);
    if (!version) return Response.json({ error: "Article not found" }, { status: 404 });
    return Response.json({ version }, { status: 201 });
  } catch (error) {
    return Response.json({ error: message(error) }, { status: 500 });
  }
}
