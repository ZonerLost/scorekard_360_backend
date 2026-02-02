import { User, IUser } from "./user.model";
import type {
  AuthProvider,
  UpdateProfileInput,
  UpdateSettingsInput,
  LinkAccountInput,
  ListUsersParams,
  UpdateMembershipInput,
} from "./user.types";
import { extractS3KeyFromUrl, fireAndForgetDelete } from "../../utils/s3.utils";

export const userService = {
  async getProfile(userId: string) {
    return User.findById(userId).select("-password");
  },

  // Profile (name, phone, username, avatar, DOB)
  async updateProfile(
    userId: string,
    updates: UpdateProfileInput
  ) {
    type EditableFields =
      | "fullName"
      | "phone"
      | "username"
      | "avatarUrl"
      | "avatarKey"
      | "dateOfBirth";

    const allowed: EditableFields[] = [
      "fullName",
      "phone",
      "username",
      "avatarUrl",
      "avatarKey",
      "dateOfBirth",
    ];
    const safeUpdates: Partial<Pick<IUser, EditableFields>> = {};

    for (const key of allowed) {
      const value = updates[key];
      if (value !== undefined) {
        // cast to any to avoid TypeScript inferring an intersection of field types
        (safeUpdates as any)[key] = value;
      }
    }

    let oldAvatarKeyToDelete: string | null = null;
    if (updates.avatarUrl !== undefined || updates.avatarKey !== undefined) {
      const existing = await User.findById(userId).select("avatarUrl avatarKey");
      if (existing) {
        const oldKey = existing.avatarKey || extractS3KeyFromUrl(existing.avatarUrl || "");
        const newKey = updates.avatarKey ?? existing.avatarKey ?? null;

        const avatarUrlChanged =
          updates.avatarUrl !== undefined && updates.avatarUrl !== existing.avatarUrl;
        const avatarKeyChanged =
          updates.avatarKey !== undefined && updates.avatarKey !== existing.avatarKey;

        if (oldKey && (avatarKeyChanged || avatarUrlChanged) && newKey !== oldKey) {
          oldAvatarKeyToDelete = oldKey;
        }
      }
    }

    const updated = await User.findByIdAndUpdate(userId, safeUpdates, {
      new: true,
      runValidators: true,
      projection: "-password",
    });

    if (updated && oldAvatarKeyToDelete) {
      fireAndForgetDelete([oldAvatarKeyToDelete]);
    }

    return updated;
  },

  async updateAvatar(
    userId: string,
    input: { avatarUrl: string; avatarKey: string }
  ) {
    const existing = await User.findById(userId).select("avatarUrl avatarKey");
    if (!existing) return null;

    const oldKey = existing.avatarKey || extractS3KeyFromUrl(existing.avatarUrl || "");

    const updated = await User.findByIdAndUpdate(
      userId,
      { avatarUrl: input.avatarUrl, avatarKey: input.avatarKey },
      { new: true, runValidators: true, projection: "-password" }
    );

    if (updated && oldKey && oldKey !== input.avatarKey) {
      fireAndForgetDelete([oldKey]);
    }

    return updated;
  },

  // Account settings (theme + language)
  async updateSettings(
    userId: string,
    updates: UpdateSettingsInput
  ) {
    const safeUpdates: Partial<Pick<IUser, "theme" | "language">> = {};
    if (updates.theme) safeUpdates.theme = updates.theme;
    if (updates.language) safeUpdates.language = updates.language;

    return User.findByIdAndUpdate(userId, safeUpdates, {
      new: true,
      runValidators: true,
      projection: "-password",
    });
  },

  // Linked accounts
  async getLinkedAccounts(userId: string) {
    const user = await User.findById(userId).select("linkedAccounts");
    return user?.linkedAccounts ?? [];
  },

  async linkAccount(
    userId: string,
    input: LinkAccountInput
  ) {
    const user = await User.findById(userId);
    if (!user) return null;

    const alreadyLinked = user.linkedAccounts.some(
      (acc) =>
        acc.provider === input.provider &&
        acc.providerId === input.providerId
    );
    if (!alreadyLinked) {
      user.linkedAccounts.push({
        provider: input.provider,
        providerId: input.providerId,
        email: input.email,
        linkedAt: new Date(),
      });
      await user.save();
    }

    return user.linkedAccounts;
  },

  async unlinkAccount(userId: string, provider: AuthProvider) {
    const user = await User.findById(userId);
    if (!user) return null;

    user.linkedAccounts = user.linkedAccounts.filter(
      (acc) => acc.provider !== provider
    );
    await user.save();

    return user.linkedAccounts;
  },

  // Deactivate account
  async deactivate(userId: string) {
    return User.findByIdAndUpdate(
      userId,
      { status: "deactivated" },
      { new: true, runValidators: true, projection: "-password" }
    );
  },

  // ----- admin stuff (unchanged) -----

  async listUsers(params: ListUsersParams) {
    const page = params.page ?? 1;
    const limit = params.limit ?? 20;

    const query: Record<string, unknown> = {};
    if (params.role) query.role = params.role;
    if (params.membershipTier) query.membershipTier = params.membershipTier;

    const [items, total] = await Promise.all([
      User.find(query)
        .select("-password")
        .skip((page - 1) * limit)
        .limit(limit)
        .sort({ createdAt: -1 }),
      User.countDocuments(query),
    ]);

    return {
      items,
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    };
  },

  async getById(id: string) {
    return User.findById(id).select("-password");
  },

  async updateMembership(id: string, membershipTier: UpdateMembershipInput) {
    return User.findByIdAndUpdate(
      id,
      { membershipTier },
      { new: true, runValidators: true, projection: "-password" }
    );
  },
};
