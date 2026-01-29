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
import { notificationService } from "../notifications/notification.service";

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

  const userId = result.userId;
  const membershipTier =
    typeof result.user === "object" &&
    result.user !== null &&
    "membershipTier" in result.user &&
    typeof (result.user as Record<string, unknown>).membershipTier === "string"
      ? String((result.user as Record<string, unknown>).membershipTier)
      : "free";

  setImmediate(() => {
    notificationService.fireAndForget(
      notificationService.notifyUser(
        userId,
        {
          type: "system",
          level: "success",
          title: "Welcome to SSL",
          message:
            "Your account is ready. Start exploring Events, Coaching, and Discounts.",
          dedupeKey: `auth:welcome:${userId}`,
        },
        { ignoreDuplicate: true }
      ),
      `auth:welcome:${userId}`
    );

    notificationService.fireAndForget(
      notificationService.notifyAdmins({
        type: "system",
        level: "info",
        title: "New user signup",
        message: `New signup: ${username} (${email}) • tier: ${membershipTier}`,
        data: { userId, email, username, membershipTier },
        dedupeKey: `admin:new-user:${userId}`,
      }),
      `admin:new-user:${userId}`
    );

    if (result.referral) {
      const referral = result.referral;

      notificationService.fireAndForget(
        notificationService.notifyUser(
          userId,
          {
            type: "broker",
            level: "info",
            title: "Referral applied",
            message: "Your referral was applied successfully. Welcome to SSL!",
            dedupeKey: `broker:referral-applied:${userId}`,
          },
          { ignoreDuplicate: true }
        ),
        `broker:referral-applied:${userId}`
      );

      notificationService.fireAndForget(
        notificationService.notifyUser(
          referral.brokerUserId,
          {
            type: "broker",
            level: "success",
            title: "New referral earned",
            message: `You earned $${referral.amount} from a new referral.`,
            data: { newUserId: referral.newUserId, amount: referral.amount },
            dedupeKey: `broker:referral-earned:${referral.brokerProfileId}:${referral.newUserId}`,
          },
          { ignoreDuplicate: true }
        ),
        `broker:referral-earned:${referral.brokerProfileId}:${referral.newUserId}`
      );
    }
  });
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
