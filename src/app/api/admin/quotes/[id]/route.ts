import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAdminApi } from "@/lib/auth/session";
import { assertSameOrigin } from "@/lib/security/origin";
import { AppError,apiError } from "@/lib/security/errors";
import { writeAudit } from "@/lib/services/audit";
const schema=z.object({text:z.string().trim().min(5).max(1200).optional(),attribution:z.string().trim().max(160).nullable().optional(),status:z.enum(["DRAFT","PUBLISHED","ARCHIVED"]).optional(),isFeatured:z.boolean().optional()});
export async function PATCH(request:Request,context:{params:Promise<{id:string}>}){try{assertSameOrigin(request);const admin=await requireAdminApi();const {id}=await context.params;const body=schema.parse(await request.json());const old=await prisma.quote.findUnique({where:{id}});if(!old)throw new AppError("NOT_FOUND","Quote not found.",404);const item=await prisma.quote.update({where:{id},data:{...body,...(body.status==="PUBLISHED"&&!old.publishedAt?{publishedAt:new Date()}:{}),...(body.status==="ARCHIVED"?{isFeatured:false}:{})}});await writeAudit({actorId:admin.id,action:"QUOTE_UPDATED",entityType:"Quote",entityId:id});return NextResponse.json({data:item});}catch(e){return apiError(e);}}
export async function DELETE(request:Request,context:{params:Promise<{id:string}>}){try{assertSameOrigin(request);const admin=await requireAdminApi();const {id}=await context.params;await prisma.quote.update({where:{id},data:{status:"ARCHIVED",isFeatured:false}});await writeAudit({actorId:admin.id,action:"QUOTE_ARCHIVED",entityType:"Quote",entityId:id});return NextResponse.json({data:{archived:true}});}catch(e){return apiError(e);}}
