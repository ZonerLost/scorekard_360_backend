import { PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env } from "../../config/env";
import { getS3Client } from "../../config/s3";
import { AppError } from "../../utils/AppError";
import { buildS3Key } from "../../utils/s3.utils";
import { ALLOWED_UPLOAD_FOLDERS, type PresignUploadBody } from "./uploads.types";

const allowedPresignContentTypes = new Set([
  "video/mp4",
  "video/quicktime",
  "video/webm",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export const uploadsService = {
  async presignPut(body: PresignUploadBody & { userId?: string }) {
    if (!env.S3_BUCKET || !env.S3_PUBLIC_BASE_URL) {
      throw new Error("S3 is not configured");
    }

    if (!ALLOWED_UPLOAD_FOLDERS.includes(body.folder)) {
      throw new AppError("Invalid upload folder", 400);
    }

    if (!body.fileName || body.fileName.length > 200) {
      throw new AppError("fileName is required", 400);
    }

    if (!body.contentType || !allowedPresignContentTypes.has(body.contentType)) {
      throw new AppError("Invalid contentType", 400);
    }

    const key = buildS3Key({
      folder: body.folder,
      originalName: body.fileName,
      userId: body.userId,
    });

    const cacheControl =
      body.contentType.startsWith("image/")
        ? "public, max-age=31536000, immutable"
        : undefined;

    const command = new PutObjectCommand({
      Bucket: env.S3_BUCKET,
      Key: key,
      ContentType: body.contentType,
      CacheControl: cacheControl,
    });

    const uploadUrl = await getSignedUrl(getS3Client(), command, {
      expiresIn: 60 * 5,
    });

    const publicBase = env.S3_PUBLIC_BASE_URL.replace(/\/+$/, "");
    const publicUrl = `${publicBase}/${key}`;

    return { uploadUrl, key, publicUrl };
  },
};

