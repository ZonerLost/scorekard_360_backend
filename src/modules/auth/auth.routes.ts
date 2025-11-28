import { Router } from "express";
import { register, login, changePassword, logout } from "./auth.controller";
import { requireAuth } from "../../middlewares/auth.middleware";

export const authRouter = Router();

// POST /api/auth/register
authRouter.post("/register", register);

// POST /api/auth/login
authRouter.post("/login", login);

// POST /api/auth/change-password
authRouter.post("/change-password", requireAuth, changePassword);

// POST /api/auth/logout
authRouter.post("/logout", requireAuth, logout);
