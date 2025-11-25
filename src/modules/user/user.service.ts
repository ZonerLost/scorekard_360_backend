import { User, IUser, MembershipTier, UserRole } from "./user.model";

export const userService = {
  async getProfile(userId: string) {
    return User.findById(userId).select("-password");
  },

  // Restrict updateable fields to avoid leaking mongoose internals through keyof IUser
  // (Document adds many methods that break strict type checks)
  async updateProfile(
    userId: string,
    updates: Partial<Pick<IUser, "fullName" | "phone" | "username">>
  ) {
    type EditableFields = "fullName" | "phone" | "username";
    const allowed: EditableFields[] = ["fullName", "phone", "username"];
    const safeUpdates: Partial<Pick<IUser, EditableFields>> = {};

    for (const key of allowed) {
      const value = updates[key];
      if (value !== undefined) {
        safeUpdates[key] = value;
      }
    }

    return User.findByIdAndUpdate(userId, safeUpdates, {
      new: true,
      runValidators: true,
      projection: "-password",
    });
  },

  async listUsers(params: {
    page?: number;
    limit?: number;
    role?: UserRole;
    membershipTier?: MembershipTier;
  }) {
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

  async updateMembership(id: string, membershipTier: MembershipTier) {
    return User.findByIdAndUpdate(
      id,
      { membershipTier },
      { new: true, runValidators: true, projection: "-password" }
    );
  },
};
