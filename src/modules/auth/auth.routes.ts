import { Router } from "express";
import {
  register,
  login,
  changePassword,
  logout,
  forgotPassword,
  resetPassword,
} from "./auth.controller";
import { requireAuth } from "../../middlewares/auth.middleware";

export const authRouter = Router();

// PUBLIC
authRouter.post("/register", register);
authRouter.post("/login", login);
authRouter.post("/forgot-password", forgotPassword);
authRouter.post("/reset-password", resetPassword);

// PROTECTED
authRouter.post("/change-password", requireAuth, changePassword);
authRouter.post("/logout", requireAuth, logout);
