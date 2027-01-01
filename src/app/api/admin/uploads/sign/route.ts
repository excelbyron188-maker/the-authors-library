import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAdminApi } from "@/lib/auth/session";
import { getCloudinary, getCloudinaryConfig } from "@/lib/media/cloudinary";
import { assertSameOrigin } from "@/lib/security/origin";
import { apiError, AppError } from "@/lib/security/errors";
import { writeAudit } from "@/lib/services/audit";

const schema = z.object({
  bookId: z.string().min(1).optional(),
  collectionId: z.string().min(1).optional(),
  bundleId: z.string().min(1).optional(),
  kind: z.enum(["COVER", "FULL_PDF", "FULL_EPUB", "PREVIEW_PDF", "PREVIEW_EPUB"]),
}).refine((value) => [value.bookId, value.collectionId, value.bundleId].filter(Boolean).length === 1, "Provide exactly one book, collection or bundle ID.");

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdminApi();
    const body = schema.parse(await request.json());
    if ((body.collectionId || body.bundleId) && body.kind !== "COVER") throw new AppError("INVALID_COLLECTION_ASSET", "Collections and bundles accept cover artwork only.");
    if (body.bookId) {
      const book = await prisma.book.findUnique({ where: { id: body.bookId }, select: { id: true } });
      if (!book) throw new AppError("BOOK_NOT_FOUND", "Create the book draft before uploading its files.", 404);
    } else if (body.collectionId) {
      const collection = await prisma.collection.findUnique({ where: { id: body.collectionId }, select: { id: true } });
      if (!collection) throw new AppError("COLLECTION_NOT_FOUND", "Create the collection draft before uploading its artwork.", 404);
    } else if (body.bundleId) {
      const bundle = await prisma.bundle.findUnique({ where: { id: body.bundleId }, select: { id: true } });
      if (!bundle) throw new AppError("BUNDLE_NOT_FOUND", "Create the bundle draft before uploading its artwork.", 404);
    }

    const { cloudName, apiKey, apiSecret } = getCloudinaryConfig();
    const timestamp = Math.floor(Date.now() / 1000);
    const isCover = body.kind === "COVER";
    const resourceType = isCover ? "image" : "raw";
    const deliveryType = isCover ? "upload" : "authenticated";
    const ownerPath = body.bookId ? `books/${body.bookId}` : body.collectionId ? `collections/${body.collectionId}` : `bundles/${body.bundleId}`;
    // Cloudinary raw assets must include their file extension in the public ID.
    // Keep this exact ID in UploadIntent so the verification lookup addresses the same asset.
    const rawExtension = body.kind.endsWith("PDF") ? ".pdf" : body.kind.endsWith("EPUB") ? ".epub" : "";
    const publicId = `author-platform/${ownerPath}/${body.kind.toLowerCase()}-${timestamp}-${randomUUID()}${rawExtension}`;
    const params = { timestamp, public_id: publicId, type: deliveryType };
    const signature = getCloudinary().utils.api_sign_request(params, apiSecret);
    const uploadIntent = await prisma.uploadIntent.create({
      data: {
        userId: admin.id,
        bookId: body.bookId ?? null,
        collectionId: body.collectionId ?? null,
        bundleId: body.bundleId ?? null,
        kind: body.kind,
        publicId,
        resourceType: isCover ? "IMAGE" : "RAW",
        deliveryType: isCover ? "UPLOAD" : "AUTHENTICATED",
        expiresAt: new Date(Date.now() + 15 * 60 * 1000),
      },
    });
    await writeAudit({ actorId: admin.id, action: "MEDIA_UPLOAD_SIGNED", entityType: body.bookId ? "Book" : body.collectionId ? "Collection" : "Bundle", entityId: body.bookId ?? body.collectionId ?? body.bundleId, metadata: { kind: body.kind } });
    return NextResponse.json({
      data: {
        uploadIntentId: uploadIntent.id,
        uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`,
        fields: { api_key: apiKey, timestamp, public_id: publicId, type: deliveryType, signature },
        maxBytes: isCover ? 8 * 1024 * 1024 : 120 * 1024 * 1024,
        requiredFormat: isCover ? "image" : body.kind.endsWith("PDF") ? "pdf" : "epub",
      },
    });
  } catch (error) { return apiError(error); }
}
