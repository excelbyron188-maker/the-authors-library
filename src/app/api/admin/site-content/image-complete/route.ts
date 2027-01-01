import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/auth/session";
import { getCloudinary } from "@/lib/media/cloudinary";
import { assertSameOrigin } from "@/lib/security/origin";
import { apiError, AppError } from "@/lib/security/errors";
import { writeAudit } from "@/lib/services/audit";

export const runtime = "nodejs";

const schema = z.object({ publicId: z.string().min(1).max(500) });

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdminApi();
    const { publicId } = schema.parse(await request.json());

    if (!publicId.startsWith("author-platform/site-content/hero-")) {
      throw new AppError("INVALID_SITE_IMAGE", "This image is not an authorized website-content upload.", 400);
    }

    const resource = await getCloudinary().api.resource(publicId, {
      resource_type: "image",
      type: "upload",
    });
    const allowedFormats = ["jpg", "jpeg", "png", "webp", "avif"];
    if (!allowedFormats.includes(String(resource.format).toLowerCase())) {
      throw new AppError("INVALID_IMAGE_FORMAT", "Use a JPG, PNG, WebP or AVIF image.", 400);
    }
    if (Number(resource.bytes) > 8 * 1024 * 1024) {
      throw new AppError("IMAGE_TOO_LARGE", "The hero image must be 8 MB or smaller.", 400);
    }
    if (typeof resource.secure_url !== "string" || !resource.secure_url.startsWith("https://")) {
      throw new AppError("IMAGE_URL_INVALID", "The uploaded image did not return a secure image URL.", 400);
    }

    await writeAudit({
      actorId: admin.id,
      action: "SITE_HERO_IMAGE_UPLOADED",
      entityType: "SITE_CONTENT",
      entityId: "home",
      metadata: { format: resource.format, bytes: Number(resource.bytes) },
    });

    return NextResponse.json({
      data: {
        secureUrl: resource.secure_url,
        format: resource.format,
        bytes: Number(resource.bytes),
      },
    });
  } catch (error) {
    return apiError(error);
  }
}
