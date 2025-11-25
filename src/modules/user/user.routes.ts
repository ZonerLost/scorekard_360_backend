import { Router } from "express";
import {
  getMe,
  updateMe,
  listUsers,
  getUserById,
  updateUserMembership,
} from "./user.controller";
import { requireAuth, requireAdmin } from "../../middlewares/auth.middleware";

export const userRouter = Router();

// All user routes require a logged-in user
userRouter.use(requireAuth);

// Current user endpoints
// GET /api/users/me
userRouter.get("/me", getMe);

// PUT /api/users/me
userRouter.put("/me", updateMe);

// Admin-only user management
// GET /api/users
userRouter.get("/", requireAdmin, listUsers);

// GET /api/users/:id
userRouter.get("/:id", requireAdmin, getUserById);

// PATCH /api/users/:id/membership
userRouter.patch("/:id/membership", requireAdmin, updateUserMembership);
