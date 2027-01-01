import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAdminApi } from "@/lib/auth/session";
import { getCloudinary } from "@/lib/media/cloudinary";
import { assertSameOrigin } from "@/lib/security/origin";
import { apiError, AppError } from "@/lib/security/errors";
import { writeAudit } from "@/lib/services/audit";

// The file's real format is verified from Cloudinary below; do not require a client-supplied format.
const schema = z.object({ uploadIntentId: z.string().min(1) });

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdminApi();
    const body = schema.parse(await request.json());
    const intent = await prisma.uploadIntent.findFirst({
      where: { id: body.uploadIntentId, userId: admin.id, completedAt: null, expiresAt: { gt: new Date() } },
    });
    if (!intent) throw new AppError("UPLOAD_INTENT_INVALID", "Upload authorization is invalid or expired.", 400);
    if ([intent.bookId, intent.collectionId, intent.bundleId].filter(Boolean).length !== 1) throw new AppError("OWNER_REQUIRED", "An upload must be associated with exactly one book, collection or bundle.", 400);
    if ((intent.collectionId || intent.bundleId) && intent.kind !== "COVER") throw new AppError("INVALID_COLLECTION_ASSET", "Collections and bundles accept cover artwork only.", 400);
    const resourceType = intent.resourceType.toLowerCase() as "image" | "raw";
    const deliveryType = intent.deliveryType.toLowerCase();
    const cloudinary = getCloudinary();
    const resource = await cloudinary.api.resource(intent.publicId, { resource_type: resourceType, type: deliveryType });
    const isCover = intent.kind === "COVER";
    const expectedFormat = isCover ? ["jpg", "jpeg", "png", "webp", "avif"] : intent.kind.endsWith("PDF") ? ["pdf"] : ["epub"];
    if (!expectedFormat.includes(String(resource.format).toLowerCase())) throw new AppError("INVALID_FILE_FORMAT", `Upload must be ${expectedFormat.join(" or ")}.`, 400);
    const maxBytes = isCover ? 8 * 1024 * 1024 : 120 * 1024 * 1024;
    if (Number(resource.bytes) > maxBytes) throw new AppError("FILE_TOO_LARGE", "The uploaded file exceeds the allowed size.", 400);

    if (isCover && intent.bookId) {
      await prisma.book.update({ where: { id: intent.bookId }, data: { coverImageUrl: resource.secure_url, coverPublicId: intent.publicId } });
    } else if (isCover && intent.collectionId) {
      await prisma.collection.update({ where: { id: intent.collectionId }, data: { coverImageUrl: resource.secure_url, coverPublicId: intent.publicId } });
    } else if (isCover && intent.bundleId) {
      await prisma.bundle.update({ where: { id: intent.bundleId }, data: { coverImageUrl: resource.secure_url, coverPublicId: intent.publicId } });
    } else if (intent.bookId) {
      await prisma.bookFile.upsert({
        where: { bookId_kind: { bookId: intent.bookId, kind: intent.kind } },
        update: {
          publicId: intent.publicId,
          assetId: resource.asset_id,
          resourceType: "RAW",
          deliveryType: "AUTHENTICATED",
          format: String(resource.format),
          bytes: BigInt(resource.bytes),
          originalFilename: typeof resource.original_filename === "string" ? resource.original_filename.slice(0, 255) : null,
        },
        create: {
          bookId: intent.bookId,
          kind: intent.kind,
          publicId: intent.publicId,
          assetId: resource.asset_id,
          resourceType: "RAW",
          deliveryType: "AUTHENTICATED",
          format: String(resource.format),
          bytes: BigInt(resource.bytes),
          originalFilename: typeof resource.original_filename === "string" ? resource.original_filename.slice(0, 255) : null,
        },
      });
      if (intent.kind.startsWith("PREVIEW")) {
        await prisma.book.update({ where: { id: intent.bookId }, data: { allowPreview: true } });
      }
    }
    await prisma.uploadIntent.update({ where: { id: intent.id }, data: { completedAt: new Date() } });
    await writeAudit({ actorId: admin.id, action: "MEDIA_UPLOAD_COMPLETED", entityType: intent.bookId ? "Book" : intent.collectionId ? "Collection" : "Bundle", entityId: intent.bookId ?? intent.collectionId ?? intent.bundleId, metadata: { kind: intent.kind, bytes: Number(resource.bytes) } });
    return NextResponse.json({ data: { message: "Upload verified and attached.", format: resource.format, bytes: resource.bytes, coverImageUrl: isCover ? resource.secure_url : undefined } });
  } catch (error) { return apiError(error); }
}
