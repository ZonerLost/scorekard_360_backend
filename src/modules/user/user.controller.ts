import { Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { userService } from "./user.service";
import { successResponse } from "../../utils/apiResponse";
import { AppError } from "../../utils/AppError";
import { AuthRequest } from "../../middlewares/auth.middleware";
import type { MembershipTier, UserRole } from "./user.model";

export const getMe = asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    throw new AppError("Unauthorized", 401);
  }

  const user = await userService.getProfile(req.user.id);
  res.json(successResponse(user, "Profile fetched"));
});

export const updateMe = asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    throw new AppError("Unauthorized", 401);
  }

  const updates = {
    fullName: req.body.fullName as string | undefined,
    phone: req.body.phone as string | undefined,
    username: req.body.username as string | undefined,
  };

  const user = await userService.updateProfile(req.user.id, updates);
  res.json(successResponse(user, "Profile updated"));
});

export const listUsers = asyncHandler(async (req: AuthRequest, res: Response) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 20;
  const role = (req.query.role as UserRole) || undefined;
  const membershipTier = (req.query.membershipTier as MembershipTier) || undefined;

  const result = await userService.listUsers({ page, limit, role, membershipTier });
  res.json(successResponse(result, "Users fetched"));
});

export const getUserById = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = await userService.getById(req.params.id);
  if (!user) {
    throw new AppError("User not found", 404);
  }
  res.json(successResponse(user, "User fetched"));
});

export const updateUserMembership = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const membershipTier = req.body.membershipTier as MembershipTier | undefined;

    if (!membershipTier || !["free", "paid", "vip"].includes(membershipTier)) {
      throw new AppError("Invalid membership tier", 400);
    }

    const user = await userService.updateMembership(req.params.id, membershipTier);
    if (!user) {
      throw new AppError("User not found", 404);
    }

    res.json(successResponse(user, "Membership updated"));
  }
);
