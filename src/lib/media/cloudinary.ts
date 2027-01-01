import "server-only";
import { v2 as cloudinary } from "cloudinary";
import { AppError } from "@/lib/security/errors";

let configured = false;
export function getCloudinary() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) {
    throw new AppError("MEDIA_NOT_CONFIGURED", "File storage is not configured yet.", 503);
  }
  if (!configured) {
    cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret, secure: true });
    configured = true;
  }
  return cloudinary;
}

export function getCloudinaryConfig() {
  if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
    throw new AppError("MEDIA_NOT_CONFIGURED", "File storage is not configured yet.", 503);
  }
  return {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
  };
}

export function signedDownloadUrl(publicId: string, format: string) {
  const client = getCloudinary();
  const expiresAt = Math.floor(Date.now() / 1000) + 5 * 60;
  return client.utils.private_download_url(publicId, format, {
    resource_type: "raw",
    type: "authenticated",
    expires_at: expiresAt,
  });
}
