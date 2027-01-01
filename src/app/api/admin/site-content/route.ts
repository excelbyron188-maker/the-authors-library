import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAdminApi } from "@/lib/auth/session";
import { assertSameOrigin } from "@/lib/security/origin";
import { apiError } from "@/lib/security/errors";

const pageSchema = z.record(z.string(), z.string().max(5000));
const schema = z.object({ pages: z.record(z.string(), pageSchema) });

export async function GET() {
  try {
    await requireAdminApi();
    const row = await prisma.siteSettings.findUnique({ where: { id: "default" } });
    const settings = row?.settings && typeof row.settings === "object" ? row.settings as Prisma.InputJsonObject : {};
    return NextResponse.json({ data: { pages: settings.pages ?? {} } });
  } catch (error) { return apiError(error); }
}

export async function PUT(request: Request) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdminApi();
    const body = schema.parse(await request.json());
    const current = await prisma.siteSettings.findUnique({ where: { id: "default" } });
    const settings = current?.settings && typeof current.settings === "object" ? current.settings as Record<string, unknown> : {};
    await prisma.siteSettings.upsert({
      where: { id: "default" },
      create: { id: "default", settings: { ...settings, pages: body.pages } },
      update: { settings: { ...settings, pages: body.pages } },
    });
    await prisma.auditLog.create({ data: { actorId: admin.id, action: "SITE_CONTENT_UPDATED", entityType: "SITE_CONTENT", metadata: { pages: Object.keys(body.pages) } } });
    for (const path of ["/", "/search", "/collections", "/bundles", "/quotes", "/announcements", "/help", "/privacy", "/terms"]) revalidatePath(path);
    return NextResponse.json({ data: { saved: true } });
  } catch (error) { return apiError(error); }
}
