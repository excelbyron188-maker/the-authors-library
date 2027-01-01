import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { requireAdminApi } from "@/lib/auth/session";
import { getCloudinary, getCloudinaryConfig } from "@/lib/media/cloudinary";
import { assertSameOrigin } from "@/lib/security/origin";
import { apiError } from "@/lib/security/errors";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await requireAdminApi();

    const { cloudName, apiKey, apiSecret } = getCloudinaryConfig();
    const timestamp = Math.floor(Date.now() / 1000);
    const publicId = `author-platform/site-content/hero-${timestamp}-${randomUUID()}`;
    const params = { timestamp, public_id: publicId, type: "upload" };
    const signature = getCloudinary().utils.api_sign_request(params, apiSecret);

    return NextResponse.json({
      data: {
        publicId,
        uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
        fields: { api_key: apiKey, timestamp, public_id: publicId, type: "upload", signature },
        maxBytes: 8 * 1024 * 1024,
      },
    });
  } catch (error) {
    return apiError(error);
  }
}
