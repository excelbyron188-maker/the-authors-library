import { NextResponse } from "next/server";
import { getPublishedBook } from "@/lib/services/catalogue";
import { apiError } from "@/lib/security/errors";

export async function GET(_request: Request, context: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await context.params;
    const book = await getPublishedBook(slug);
    if (!book) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Book not found." } }, { status: 404 });
    return NextResponse.json({ data: book }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
  } catch (error) { return apiError(error); }
}
