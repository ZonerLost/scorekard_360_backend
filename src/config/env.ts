import dotenv from "dotenv";

dotenv.config();

type NodeEnv = "development" | "production" | "test";

const required = (value: string | undefined, name: string): string => {
  if (!value) throw new Error(`Missing required env var: ${name}`);
  return value;
};

const nodeEnv: NodeEnv = (process.env.NODE_ENV as NodeEnv) || "development";

const requiredInProduction = (
  value: string | undefined,
  name: string
): string | undefined => {
  if (nodeEnv === "production") {
    return required(value, name);
  }
  return value;
};

export const env: {
  nodeEnv: NodeEnv;
  port: number;
  mongoUri: string;
  jwtSecret: string;
  jwtExpiresIn: string;
  adminEmail?: string;
  adminUsername?: string;
  adminPassword?: string;
  adminFullName?: string;
  smtpHost: string;
  smtpPort: number;
  smtpUser: string;
  smtpPass: string;
  smtpFrom: string;
  frontendUrl: string;
  STRIPE_SECRET_KEY: string;
  STRIPE_WEBHOOK_SECRET: string;
  APP_URL: string;
  API_URL: string;
  AWS_REGION?: string;
  S3_BUCKET?: string;
  AWS_ACCESS_KEY_ID?: string;
  AWS_SECRET_ACCESS_KEY?: string;
  S3_PUBLIC_BASE_URL?: string;
} = {
  nodeEnv,
  port: Number(process.env.PORT) || 4000,
  mongoUri: required(process.env.MONGO_URI, "MONGO_URI"),
  jwtSecret: required(process.env.JWT_SECRET, "JWT_SECRET"),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  adminEmail: process.env.ADMIN_EMAIL,
  adminUsername: process.env.ADMIN_USERNAME,
  adminPassword: process.env.ADMIN_PASSWORD,
  adminFullName: process.env.ADMIN_FULL_NAME,


  smtpHost: process.env.SMTP_HOST!,
  smtpPort: Number(process.env.SMTP_PORT || 587),
  smtpUser: process.env.SMTP_USER!,
  smtpPass: process.env.SMTP_PASS!,
  smtpFrom: process.env.SMTP_FROM!,
  frontendUrl: process.env.FRONTEND_URL!,
  STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY!,
  STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET!,
  APP_URL: process.env.APP_URL || "http://localhost:5173",
  API_URL: process.env.API_URL || "http://localhost:4000",

  AWS_REGION: requiredInProduction(process.env.AWS_REGION, "AWS_REGION"),
  S3_BUCKET: requiredInProduction(process.env.S3_BUCKET, "S3_BUCKET"),
  AWS_ACCESS_KEY_ID: requiredInProduction(
    process.env.AWS_ACCESS_KEY_ID,
    "AWS_ACCESS_KEY_ID"
  ),
  AWS_SECRET_ACCESS_KEY: requiredInProduction(
    process.env.AWS_SECRET_ACCESS_KEY,
    "AWS_SECRET_ACCESS_KEY"
  ),
  S3_PUBLIC_BASE_URL: requiredInProduction(
    process.env.S3_PUBLIC_BASE_URL,
    "S3_PUBLIC_BASE_URL"
  ),
};
