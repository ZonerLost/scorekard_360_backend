import multer from "multer";
import type { RequestHandler } from "express";
import { AppError } from "../utils/AppError";

const imageMimes = new Set(["image/jpeg", "image/png", "image/webp"]);
const videoMimes = new Set(["video/mp4", "video/quicktime", "video/webm"]);

const memoryStorage = multer.memoryStorage();

const makeSingle = (opts: {
  fieldName: string;
  maxBytes: number;
  allowedMimes: Set<string>;
}): RequestHandler => {
  const instance = multer({
    storage: memoryStorage,
    limits: { fileSize: opts.maxBytes, files: 1 },
    fileFilter: (_req, file, cb) => {
      if (!opts.allowedMimes.has(file.mimetype)) {
        return cb(new AppError("Invalid file type", 400));
      }
      cb(null, true);
    },
  }).single(opts.fieldName);

  const handler: RequestHandler = (req, res, next) => {
    instance(req, res, (err: unknown) => {
      if (!err) return next();
      if (err instanceof AppError) return next(err);
      if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
          return next(new AppError("File too large", 400));
        }
        return next(new AppError(err.message, 400));
      }
      return next(new AppError("File upload failed", 400));
    });
  };

  return handler;
};

const makeFields = (opts: {
  fields: Array<{ name: string; maxCount?: number }>;
  maxBytes: number;
  allowedMimes: Set<string>;
}): RequestHandler => {
  const instance = multer({
    storage: memoryStorage,
    limits: { fileSize: opts.maxBytes },
    fileFilter: (_req, file, cb) => {
      if (!opts.allowedMimes.has(file.mimetype)) {
        return cb(new AppError("Invalid file type", 400));
      }
      cb(null, true);
    },
  }).fields(opts.fields);

  const handler: RequestHandler = (req, res, next) => {
    instance(req, res, (err: unknown) => {
      if (!err) return next();
      if (err instanceof AppError) return next(err);
      if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
          return next(new AppError("File too large", 400));
        }
        return next(new AppError(err.message, 400));
      }
      return next(new AppError("File upload failed", 400));
    });
  };

  return handler;
};

// Images: keep memory uploads small (server-side compression + upload)
export const uploadImageSingle = (fieldName: string) =>
  makeSingle({ fieldName, maxBytes: 10 * 1024 * 1024, allowedMimes: imageMimes });

// Videos: memory storage is NOT recommended for large videos; prefer presigned PUT.
export const uploadVideoSingle = (fieldName: string) =>
  makeSingle({
    fieldName,
    maxBytes: 300 * 1024 * 1024,
    allowedMimes: videoMimes,
  });

export const uploadAnyMedia = (
  fields: Array<{ name: string; maxCount?: number }>,
  opts?: { maxBytes?: number }
) =>
  makeFields({
    fields,
    maxBytes: opts?.maxBytes ?? 10 * 1024 * 1024,
    allowedMimes: new Set([...imageMimes, ...videoMimes]),
  });
