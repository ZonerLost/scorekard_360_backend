import { Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { userService } from "./user.service";
import { successResponse } from "../../utils/apiResponse";
import { AppError } from "../../utils/AppError";
import { AuthRequest } from "../../middlewares/auth.middleware";
import { uploadBufferToS3, buildS3Key } from "../../utils/s3.utils";
import { compressImage } from "../../utils/media.utils";
import { singleParam } from "../../utils/express.utils";
import type {
  MembershipTier,
  UserRole,
  ThemePreference,
  AuthProvider,
  UpdateProfileInput,
  UpdateSettingsInput,
  LinkAccountInput,
} from "./user.types";

// ----- current user -----

export const getMe = asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    throw new AppError("Unauthorized", 401);
  }

  const user = await userService.getProfile(req.user.id);
  res.json(successResponse(user, "Profile fetched"));
});

export const updateMe = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      throw new AppError("Unauthorized", 401);
    }

    const updates: UpdateProfileInput = {
      fullName: req.body.fullName as string | undefined,
      phone: req.body.phone as string | undefined,
      username: req.body.username as string | undefined,
      avatarUrl: req.body.avatarUrl as string | undefined,
      avatarKey: req.body.avatarKey as string | undefined,
      dateOfBirth: req.body.dateOfBirth
        ? new Date(req.body.dateOfBirth)
        : undefined,
    };

    const user = await userService.updateProfile(req.user.id, updates);
    res.json(successResponse(user, "Profile updated"));
  }
);

export const updateMyAvatar = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      throw new AppError("Unauthorized", 401);
    }

    const file = req.file;
    if (!file) {
      throw new AppError("avatar file is required", 400);
    }

    const compressed = await compressImage(file.buffer, file.mimetype);
    const originalWithWebp =
      file.originalname.replace(/\.[^/.]+$/, "") + `.${compressed.ext}`;

    const key = buildS3Key({
      folder: "users/avatars",
      originalName: originalWithWebp,
      userId: req.user.id,
    });

    const uploaded = await uploadBufferToS3({
      buffer: compressed.buffer,
      key,
      contentType: compressed.contentType,
      cacheControl: "public, max-age=31536000, immutable",
    });

    const user = await userService.updateAvatar(req.user.id, {
      avatarUrl: uploaded.url,
      avatarKey: uploaded.key,
    });

    res.json(successResponse(user, "Avatar updated"));
  }
);

// Account settings (theme + language)
export const updateMySettings = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      throw new AppError("Unauthorized", 401);
    }

    const settings: UpdateSettingsInput = {
      theme: req.body.theme as ThemePreference | undefined,
      language: req.body.language as string | undefined,
    };

    const user = await userService.updateSettings(req.user.id, settings);

    res.json(successResponse(user, "Settings updated"));
  }
);

// Linked accounts
export const getMyLinkedAccounts = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      throw new AppError("Unauthorized", 401);
    }

    const accounts = await userService.getLinkedAccounts(req.user.id);
    res.json(successResponse(accounts, "Linked accounts fetched"));
  }
);

export const linkMyAccount = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      throw new AppError("Unauthorized", 401);
    }

    const { provider, providerId, email } = req.body as LinkAccountInput;

    if (!provider || !providerId) {
      throw new AppError("Provider and providerId are required", 400);
    }

    const accounts = await userService.linkAccount(req.user.id, {
      provider,
      providerId,
      email,
    });

    if (!accounts) {
      throw new AppError("User not found", 404);
    }

    res.json(successResponse(accounts, "Account linked"));
  }
);

export const unlinkMyAccount = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      throw new AppError("Unauthorized", 401);
    }

    const provider = req.params.provider as AuthProvider;

    const accounts = await userService.unlinkAccount(req.user.id, provider);

    if (!accounts) {
      throw new AppError("User not found", 404);
    }

    res.json(successResponse(accounts, "Account unlinked"));
  }
);

// Deactivate account
export const deactivateMe = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      throw new AppError("Unauthorized", 401);
    }

    const user = await userService.deactivate(req.user.id);
    if (!user) {
      throw new AppError("User not found", 404);
    }

    res.json(successResponse(user, "Account deactivated"));
  }
);

// ----- admin -----

export const listUsers = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const role = (req.query.role as UserRole) || undefined;
    const membershipTier = (req.query.membershipTier as MembershipTier) || undefined;

    const result = await userService.listUsers({
      page,
      limit,
      role,
      membershipTier,
    });
    res.json(successResponse(result, "Users fetched"));
  }
);

export const getUserById = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const userId = singleParam(req.params.id);
    const user = await userService.getById(userId);
    if (!user) {
      throw new AppError("User not found", 404);
    }
    res.json(successResponse(user, "User fetched"));
  }
);

export const updateUserMembership = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const membershipTier = req.body
      .membershipTier as MembershipTier | undefined;

    if (!membershipTier || !["free", "paid", "vip"].includes(membershipTier)) {
      throw new AppError("Invalid membership tier", 400);
    }

    const user = await userService.updateMembership(
      singleParam(req.params.id),
      membershipTier
    );
    if (!user) {
      throw new AppError("User not found", 404);
    }

    res.json(successResponse(user, "Membership updated"));
  }
);
