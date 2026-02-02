import sharp from "sharp";
import { AppError } from "./AppError";

export type CompressedImage = {
  buffer: Buffer;
  contentType: string;
  ext: string;
  size: number;
};

const allowedImageMimes = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function compressImage(
  input: Buffer,
  mime: string
): Promise<CompressedImage> {
  if (!allowedImageMimes.has(mime)) {
    throw new AppError("Unsupported image type. Use jpeg, png, or webp.", 400);
  }

  const pipeline = sharp(input, { failOnError: false }).rotate();

  const buffer = await pipeline
    .resize({ width: 1600, withoutEnlargement: true })
    .webp({ quality: 80 })
    .toBuffer();

  return {
    buffer,
    contentType: "image/webp",
    ext: "webp",
    size: buffer.length,
  };
}

