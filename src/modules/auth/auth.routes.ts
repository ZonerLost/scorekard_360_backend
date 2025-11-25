import { Router } from "express";
import { register, login } from "./auth.controller";

export const authRouter = Router();

// POST /api/auth/register
authRouter.post("/register", register);

// POST /api/auth/login
authRouter.post("/login", login);
