import { Router } from "express";
import { requireAuth } from "../../middlewares/auth.middleware";
import { uploadImageSingle } from "../../middlewares/upload.middleware";
import { presignUpload, uploadImage } from "./uploads.controller";

export const uploadsRouter = Router();

uploadsRouter.use(requireAuth);

uploadsRouter.post("/presign", presignUpload);
uploadsRouter.post("/image", uploadImageSingle("file"), uploadImage);

