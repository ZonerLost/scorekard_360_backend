import { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { authService } from "./auth.service";
import { successResponse } from "../../utils/apiResponse";
import { AppError } from "../../utils/AppError";
import type { UserRole } from "../user/user.model";

export const register = asyncHandler(async (req: Request, res: Response) => {
  const {
    fullName,
    email,
    phone,
    username,
    password,
    dateOfBirth,
    role,
  } = req.body as {
    fullName: string;
    email: string;
    phone?: string;
    username: string;
    password: string;
    dateOfBirth: string;
    role?: UserRole;
  };

  if (!fullName || !email || !username || !password || !dateOfBirth) {
    throw new AppError("Missing required fields", 400);
  }

  const result = await authService.register({
    fullName,
    email,
    phone,
    username,
    password,
    dateOfBirth,
    role,
  });

  res.status(201).json(
    successResponse(
      {
        token: result.token,
        user: result.user,
      },
      "Registration successful"
    )
  );
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body as {
    email: string;
    password: string;
  };

  if (!email || !password) {
    throw new AppError("Email and password are required", 400);
  }

  const result = await authService.login({ email, password });

  res.json(
    successResponse(
      {
        token: result.token,
        user: result.user,
      },
      "Login successful"
    )
  );
});
