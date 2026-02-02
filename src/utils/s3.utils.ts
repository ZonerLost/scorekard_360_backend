import path from "path";
import crypto from "crypto";
import {
  DeleteObjectCommand,
  DeleteObjectsCommand,
  PutObjectCommand,
  type ObjectIdentifier,
} from "@aws-sdk/client-s3";
import { env } from "../config/env";
import { getS3Client } from "../config/s3";
import { logger } from "../config/logger";

export type BuildS3KeyInput = {
  folder: string;
  originalName: string;
  userId?: string;
  entityId?: string;
};

const ensureConfigured = () => {
  if (!env.S3_BUCKET) throw new Error("S3_BUCKET is not configured");
  if (!env.S3_PUBLIC_BASE_URL)
    throw new Error("S3_PUBLIC_BASE_URL is not configured");
};

const safeFolder = (folder: string) => folder.replace(/^\/+/, "").replace(/\/+$/, "");

const safeName = (name: string) =>
  name
    .normalize("NFKD")
    .replace(/[^\w.\-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^\-+|\-+$/g, "")
    .slice(0, 80);

export function buildS3Key(input: BuildS3KeyInput): string {
  const folder = safeFolder(input.folder);
  const ext = path.extname(input.originalName || "").toLowerCase();
  const base = safeName(path.basename(input.originalName || "file", ext)) || "file";

  const now = new Date();
  const yyyy = String(now.getUTCFullYear());
  const mm = String(now.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(now.getUTCDate()).padStart(2, "0");

  const randomId = crypto.randomUUID();
  const prefixParts = [
    input.userId ? `u_${safeName(input.userId)}` : null,
    input.entityId ? `e_${safeName(input.entityId)}` : null,
  ].filter(Boolean) as string[];

  const prefix = prefixParts.length ? `${prefixParts.join("_")}_` : "";
  return `${folder}/${yyyy}/${mm}/${dd}/${prefix}${randomId}-${base}${ext || ""}`;
}

export type UploadBufferToS3Input = {
  buffer: Buffer;
  key: string;
  contentType: string;
  cacheControl?: string;
};

export async function uploadBufferToS3(input: UploadBufferToS3Input) {
  ensureConfigured();

  const s3 = getS3Client();

  const result = await s3.send(
    new PutObjectCommand({
      Bucket: env.S3_BUCKET,
      Key: input.key,
      Body: input.buffer,
      ContentType: input.contentType,
      CacheControl: input.cacheControl,
    })
  );

  const base = (env.S3_PUBLIC_BASE_URL as string).replace(/\/+$/, "");

  return {
    url: `${base}/${input.key}`,
    key: input.key,
    etag: result.ETag,
    size: input.buffer.length,
    contentType: input.contentType,
  };
}

export async function deleteS3Object(input: { key: string }) {
  ensureConfigured();
  const s3 = getS3Client();
  await s3.send(
    new DeleteObjectCommand({
      Bucket: env.S3_BUCKET,
      Key: input.key,
    })
  );
}

export async function deleteS3Objects(input: { keys: string[] }) {
  ensureConfigured();
  const keys = (input.keys || []).filter(Boolean);
  if (keys.length === 0) return;

  const objects: ObjectIdentifier[] = keys.map((Key) => ({ Key }));
  const s3 = getS3Client();

  await s3.send(
    new DeleteObjectsCommand({
      Bucket: env.S3_BUCKET,
      Delete: { Objects: objects, Quiet: true },
    })
  );
}

export function extractS3KeyFromUrl(url: string): string | null {
  if (!url || typeof url !== "string") return null;

  try {
    const parsed = new URL(url);
    const hostname = parsed.hostname.toLowerCase();
    const pathname = parsed.pathname.replace(/^\/+/, "");

    // Match common virtual-hosted style:
    // https://bucket.s3.region.amazonaws.com/key
    // https://bucket.s3.amazonaws.com/key
    const bucket = env.S3_BUCKET?.toLowerCase();
    if (bucket) {
      const isVirtualHosted =
        hostname === `${bucket}.s3.amazonaws.com` ||
        hostname.startsWith(`${bucket}.s3.`) ||
        hostname === bucket;

      if (isVirtualHosted) {
        return decodeURIComponent(pathname) || null;
      }

      // Path-style:
      // https://s3.region.amazonaws.com/bucket/key
      // https://s3.amazonaws.com/bucket/key
      if (hostname === "s3.amazonaws.com" || hostname.startsWith("s3.")) {
        const parts = pathname.split("/");
        if (parts[0]?.toLowerCase() === bucket) {
          return decodeURIComponent(parts.slice(1).join("/")) || null;
        }
      }
    }

    const publicBase = env.S3_PUBLIC_BASE_URL;
    if (publicBase) {
      const publicParsed = new URL(publicBase);
      if (publicParsed.hostname.toLowerCase() === hostname) {
        const basePath = publicParsed.pathname.replace(/^\/+/, "").replace(/\/+$/, "");
        if (!basePath) return decodeURIComponent(pathname) || null;
        if (pathname.toLowerCase().startsWith(`${basePath.toLowerCase()}/`)) {
          return decodeURIComponent(pathname.slice(basePath.length + 1)) || null;
        }
      }
    }

    return null;
  } catch {
    return null;
  }
}

export function fireAndForgetDelete(keys: Array<string | null | undefined>) {
  const cleaned = Array.from(
    new Set((keys || []).filter((k): k is string => !!k && typeof k === "string"))
  );
  if (cleaned.length === 0) return;

  setImmediate(async () => {
    try {
      await deleteS3Objects({ keys: cleaned });
    } catch (err) {
      logger.error("S3 cleanup failed", { keys: cleaned, err });
    }
  });
}

