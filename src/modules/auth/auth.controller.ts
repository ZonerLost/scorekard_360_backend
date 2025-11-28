import { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { authService } from "./auth.service";
import { successResponse } from "../../utils/apiResponse";
import { AppError } from "../../utils/AppError";
import type {
  RegisterInput,
  LoginInput,
  ChangePasswordInput,
} from "./auth.types";
import { AuthRequest } from "../../middlewares/auth.middleware";

export const register = asyncHandler(async (req: Request, res: Response) => {
  const { email, username, password, role, brokerCode } =
    req.body as RegisterInput;

  if (!email || !username || !password) {
    throw new AppError("Missing required fields", 400);
  }

  const result = await authService.register({
    email,
    username,
    password,
    role,
    brokerCode,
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
  const { email, password } = req.body as LoginInput;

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

// Change password (Account Settings → Change Password)
export const changePassword = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { currentPassword, newPassword } = req.body as ChangePasswordInput;

    if (!currentPassword || !newPassword) {
      throw new AppError("Current and new password are required", 400);
    }

    await authService.changePassword(req.user!.id, {
      currentPassword,
      newPassword,
    });

    res.json(successResponse(null, "Password changed successfully"));
  }
);

// Logout (Profile → Log Out)
export const logout = asyncHandler(async (_req: AuthRequest, res: Response) => {
  // JWT logout is handled on the client by dropping the token
  res.json(successResponse(null, "Logged out"));
});
