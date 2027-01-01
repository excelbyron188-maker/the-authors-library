import "server-only";
import { prisma } from "@/lib/db/prisma";

export type PageContent = Record<string, string>;
export async function getPageContent(page: string): Promise<PageContent> {
  try {
    const row = await prisma.siteSettings.findUnique({ where: { id: "default" }, select: { settings: true } });
    const settings = row?.settings && typeof row.settings === "object" ? row.settings as Record<string, unknown> : {};
    const pages = settings.pages && typeof settings.pages === "object" ? settings.pages as Record<string, unknown> : {};
    const value = pages[page];
    return value && typeof value === "object" ? value as PageContent : {};
  } catch { return {}; }
}
