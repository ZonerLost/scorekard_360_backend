import { S3Client } from "@aws-sdk/client-s3";
import { env } from "./env";

let cachedClient: S3Client | null = null;

export const getS3Client = (): S3Client => {
  if (cachedClient) return cachedClient;

  if (!env.AWS_REGION) {
    throw new Error("AWS_REGION is required to initialize S3 client");
  }

  const hasStaticCreds = !!(
    env.AWS_ACCESS_KEY_ID && env.AWS_SECRET_ACCESS_KEY
  );

  cachedClient = new S3Client({
    region: env.AWS_REGION,
    credentials: hasStaticCreds
      ? {
          accessKeyId: env.AWS_ACCESS_KEY_ID as string,
          secretAccessKey: env.AWS_SECRET_ACCESS_KEY as string,
        }
      : undefined,
  });

  return cachedClient;
};

