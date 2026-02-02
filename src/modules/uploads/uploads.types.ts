export const ALLOWED_UPLOAD_FOLDERS = [
  "users/avatars",
  "events/covers",
  "coaching/videos",
  "coaching/thumbnails",
  "founders/avatars",
  "founders/hero",
  "discounts/qr",
] as const;

export type UploadFolder = (typeof ALLOWED_UPLOAD_FOLDERS)[number];

export type PresignUploadBody = {
  folder: UploadFolder;
  fileName: string;
  contentType: string;
};

