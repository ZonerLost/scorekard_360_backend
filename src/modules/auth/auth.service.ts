import bcrypt from "bcrypt";
import jwt, { SignOptions } from "jsonwebtoken";
import crypto from "node:crypto";
import { User, IUser } from "../user/user.model";
import { env } from "../../config/env";
import { AppError } from "../../utils/AppError";
import { brokerService } from "../broker/broker.service";
import type {
  RegisterInput,
  LoginInput,
  ChangePasswordInput,
  ForgotPasswordInput,
  ResetPasswordInput, 
} from "./auth.types";

export const authService = {
  async register(input: RegisterInput) {
    const existingEmail = await User.findOne({ email: input.email });
    if (existingEmail) {
      throw new AppError("Email already in use", 400);
    }

    const existingUsername = await User.findOne({ username: input.username });
    if (existingUsername) {
      throw new AppError("Username already in use", 400);
    }

    const hashedPassword = await bcrypt.hash(input.password, 10);

    const user = await User.create({
      email: input.email,
      username: input.username,
      password: hashedPassword,
      role: input.role && input.role !== "admin" ? input.role : "user",
      membershipTier: "free",
      // fullName / phone / dateOfBirth will be filled later via profile screen
    });

    let referral: Awaited<ReturnType<typeof brokerService.handleReferralOnSignup>> =
      null;
    if (input.brokerCode) {
      try {
        referral = await brokerService.handleReferralOnSignup(
          input.brokerCode,
          user._id.toString()
        );
      } catch (err) {
        console.error("Failed to handle referral on signup", err);
      }
    }

    const token = generateToken(user);

    return {
      token,
      user: sanitizeUser(user),
      userId: user._id.toString(),
      referral,
    };
  },

  async login(input: LoginInput) {
    const user = await User.findOne({ email: input.email });
    if (!user) {
      throw new AppError("Invalid credentials", 401);
    }

    const match = await bcrypt.compare(input.password, user.password);
    if (!match) {
      throw new AppError("Invalid credentials", 401);
    }

    if (user.status === "deactivated") {
      throw new AppError("Account is deactivated", 403);
    }

    const token = generateToken(user);

    return {
      token,
      user: sanitizeUser(user),
    };
  },

  async changePassword(userId: string, input: ChangePasswordInput) {
    const user = await User.findById(userId);
    if (!user) {
      throw new AppError("User not found", 404);
    }

    const match = await bcrypt.compare(input.currentPassword, user.password);
    if (!match) {
      throw new AppError("Current password is incorrect", 400);
    }

    user.password = await bcrypt.hash(input.newPassword, 10);
    await user.save();
  },

  // ---------- FORGOT PASSWORD FLOW ----------

  /**
   * Generates a reset token for a given email.
   * For security, this returns null if no user is found (no email enumeration).
   */
  async requestPasswordReset(email: string): Promise<string | null> {
    const user = await User.findOne({ email });
    if (!user) {
      // Don't reveal whether the email exists
      return null;
    }

    const resetToken = crypto.randomBytes(32).toString("hex");
    const hashedToken = crypto
      .createHash("sha256")
      .update(resetToken)
      .digest("hex");

    user.passwordResetToken = hashedToken;
    user.passwordResetExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 min
    await user.save({ validateBeforeSave: false });

    return resetToken; // raw token (for email link)
  },

  async resetPassword(input: ResetPasswordInput) {
    const hashedToken = crypto
      .createHash("sha256")
      .update(input.token)
      .digest("hex");

    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: new Date() },
    });

    if (!user) {
      throw new AppError("Token is invalid or has expired", 400);
    }

    user.password = await bcrypt.hash(input.password, 10);
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;

    await user.save();

    const token = generateToken(user);
    return {
      token,
      user: sanitizeUser(user),
    };
  },
};

function generateToken(user: IUser) {
  const payload = {
    id: user._id.toString(),
    role: user.role,
    membershipTier: user.membershipTier,
  };

  return jwt.sign(payload, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn as SignOptions["expiresIn"],
  });
}

function sanitizeUser(user: IUser) {
  const obj = user.toObject();
  delete (obj as any).password;
  return obj;
}
