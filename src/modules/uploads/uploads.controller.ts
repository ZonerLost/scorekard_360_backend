import { Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { successResponse } from "../../utils/apiResponse";
import { AppError } from "../../utils/AppError";
import type { AuthRequest } from "../../middlewares/auth.middleware";
import { uploadsService } from "./uploads.service";
import { uploadBufferToS3, buildS3Key } from "../../utils/s3.utils";
import { compressImage } from "../../utils/media.utils";
import { ALLOWED_UPLOAD_FOLDERS, type UploadFolder } from "./uploads.types";

export const presignUpload = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) throw new AppError("Unauthorized", 401);

    const { folder, fileName, contentType } = (req.body ?? {}) as {
      folder?: UploadFolder;
      fileName?: string;
      contentType?: string;
    };

    if (!folder || !fileName || !contentType) {
      throw new AppError("folder, fileName and contentType are required", 400);
    }

    const result = await uploadsService.presignPut({
      folder: folder as UploadFolder,
      fileName: String(fileName || ""),
      contentType: String(contentType || ""),
      userId: req.user.id,
    });

    res.json(successResponse(result, "Upload URL created"));
  }
);

export const uploadImage = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) throw new AppError("Unauthorized", 401);

    const folder = String(((req.body ?? {}) as any).folder || "") as UploadFolder;
    if (!ALLOWED_UPLOAD_FOLDERS.includes(folder)) {
      throw new AppError("Invalid upload folder", 400);
    }

    const file = req.file;
    if (!file) {
      throw new AppError("file is required", 400);
    }

    const compressed = await compressImage(file.buffer, file.mimetype);
    const originalWithWebp =
      file.originalname.replace(/\.[^/.]+$/, "") + `.${compressed.ext}`;

    const key = buildS3Key({
      folder,
      originalName: originalWithWebp,
      userId: req.user.id,
    });

    const uploaded = await uploadBufferToS3({
      buffer: compressed.buffer,
      key,
      contentType: compressed.contentType,
      cacheControl: "public, max-age=31536000, immutable",
    });

    res.json(
      successResponse(
        {
          url: uploaded.url,
          key: uploaded.key,
          size: uploaded.size,
          contentType: uploaded.contentType,
        },
        "Image uploaded"
      )
    );
  }
);
