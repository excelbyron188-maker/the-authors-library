import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAdminApi } from "@/lib/auth/session";
import { assertSameOrigin } from "@/lib/security/origin";
import { apiError } from "@/lib/security/errors";
import { writeAudit } from "@/lib/services/audit";
const schema=z.object({text:z.string().trim().min(5).max(1200),attribution:z.string().trim().max(160).optional().nullable(),status:z.enum(["DRAFT","PUBLISHED","ARCHIVED"]).default("DRAFT"),isFeatured:z.boolean().default(false)});
export async function GET(){try{await requireAdminApi();const items=await prisma.quote.findMany({orderBy:{updatedAt:"desc"},take:200});return NextResponse.json({data:items},{headers:{"Cache-Control":"private,no-store"}});}catch(e){return apiError(e);}}
export async function POST(request:Request){try{assertSameOrigin(request);const admin=await requireAdminApi();const body=schema.parse(await request.json());const item=await prisma.quote.create({data:{...body,publishedAt:body.status==="PUBLISHED"?new Date():null}});await writeAudit({actorId:admin.id,action:"QUOTE_CREATED",entityType:"Quote",entityId:item.id});return NextResponse.json({data:item},{status:201});}catch(e){return apiError(e);}}
