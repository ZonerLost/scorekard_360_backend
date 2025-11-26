import bcrypt from "bcrypt";
import jwt, { SignOptions } from "jsonwebtoken";
import { User, IUser } from "../user/user.model";
import { env } from "../../config/env";
import { AppError } from "../../utils/AppError";
import { brokerService } from "../broker/broker.service";
import type { RegisterInput, LoginInput } from "./auth.types";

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
      fullName: input.fullName,
      email: input.email,
      phone: input.phone,
      username: input.username,
      password: hashedPassword,
      dateOfBirth: new Date(input.dateOfBirth),
      role: input.role && input.role !== "admin" ? input.role : "user",
      membershipTier: "free", // default on signup
    });

    if (input.brokerCode) {
      try {
        await brokerService.handleReferralOnSignup(
          input.brokerCode,
          user._id.toString()
        );
      } catch (err) {
        // Log and continue so signup flow is not blocked
        console.error("Failed to handle referral on signup", err);
      }
    }

    const token = generateToken(user);

    return {
      token,
      user: sanitizeUser(user),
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
    expiresIn: env.jwtExpiresIn as jwt.SignOptions["expiresIn"],
  });
}

function sanitizeUser(user: IUser) {
  const obj = user.toObject();
  delete (obj as any).password;
  return obj;
}
