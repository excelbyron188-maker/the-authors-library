import { NextResponse } from "next/server";
import { listPublishedBooks } from "@/lib/services/catalogue";
import { apiError } from "@/lib/security/errors";

export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const result = await listPublishedBooks({
      q: params.get("q") ?? undefined,
      category: params.get("category") ?? undefined,
      genre: params.get("genre") ?? undefined,
      sort: params.get("sort") ?? undefined,
      page: Math.max(1, Number(params.get("page") ?? 1) || 1),
      pageSize: Math.max(1, Math.min(30, Number(params.get("pageSize") ?? 12) || 12)),
    });
    return NextResponse.json({ data: result }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
  } catch (error) { return apiError(error); }
}
