import { Router } from "express";
import {
  getMe,
  updateMe,
  updateMySettings,
  getMyLinkedAccounts,
  linkMyAccount,
  unlinkMyAccount,
  deactivateMe,
  listUsers,
  getUserById,
  updateUserMembership,
  updateMyAvatar,
} from "./user.controller";
import { requireAuth, requireAdmin } from "../../middlewares/auth.middleware";
import { uploadImageSingle } from "../../middlewares/upload.middleware";

export const userRouter = Router();

// All user routes require a logged-in user
userRouter.use(requireAuth);

// Current user endpoints
userRouter.get("/me", getMe);
userRouter.put("/me", updateMe);
userRouter.patch("/me/avatar", uploadImageSingle("avatar"), updateMyAvatar);
userRouter.put("/me/settings", updateMySettings);

userRouter.get("/me/linked-accounts", getMyLinkedAccounts);
userRouter.post("/me/linked-accounts", linkMyAccount);
userRouter.delete("/me/linked-accounts/:provider", unlinkMyAccount);

userRouter.post("/me/deactivate", deactivateMe);

// Admin-only user management
userRouter.get("/", requireAdmin, listUsers);
userRouter.get("/:id", requireAdmin, getUserById);
userRouter.patch("/:id/membership", requireAdmin, updateUserMembership);
