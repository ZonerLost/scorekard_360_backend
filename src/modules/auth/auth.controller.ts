import { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { authService } from "./auth.service";
import { successResponse } from "../../utils/apiResponse";
import { AppError } from "../../utils/AppError";
import type {
  RegisterInput,
  LoginInput,
  ChangePasswordInput,
  ResetPasswordInput,
  ForgotPasswordInput,
} from "./auth.types";
import { AuthRequest } from "../../middlewares/auth.middleware";
import { env } from "../../config/env";
import { emailService } from "../../utils/emailService";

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

// ---------- NEW: FORGOT + RESET PASSWORD ----------

export const forgotPassword = asyncHandler(
  async (req: Request, res: Response) => {
    const { email } = req.body as ForgotPasswordInput;

    if (!email) {
      throw new AppError("Email is required", 400);
    }

    const resetToken = await authService.requestPasswordReset(email);

    // For security, always respond success even if user not found
    if (resetToken) {
      const resetUrl = `${env.frontendUrl}/reset-password?token=${resetToken}`;
      await emailService.sendPasswordResetEmail(email, resetUrl);
    }

    res.json(
      successResponse(
        null,
        "If an account with that email exists, a password reset link has been sent"
      )
    );
  }
);

export const resetPassword = asyncHandler(
  async (req: Request, res: Response) => {
    const { token, password } = req.body as ResetPasswordInput;

    if (!token || !password) {
      throw new AppError("Token and new password are required", 400);
    }

    const result = await authService.resetPassword({ token, password });

    res.json(
      successResponse(
        {
          token: result.token,
          user: result.user,
        },
        "Password has been reset"
      )
    );
  }
);
// Logout (Profile → Log Out)
export const logout = asyncHandler(async (_req: AuthRequest, res: Response) => {
  // JWT logout is handled on the client by dropping the token
  res.json(successResponse(null, "Logged out"));
});
