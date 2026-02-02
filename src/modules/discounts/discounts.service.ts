import {
  DiscountOffer,
  DiscountRedemption,
  IDiscountOffer,
} from "./discounts.model";
import {
  DiscountFilterOptions,
  NearbyFilterOptions,
  isUnlockedForTier,
} from "./discounts.types";
import type { MembershipTier } from "../user/user.model";
import { AppError } from "../../utils/AppError";
import { extractS3KeyFromUrl, fireAndForgetDelete } from "../../utils/s3.utils";

export const discountsService = {
  // ---------- PUBLIC INFO ----------

  getCategories() {
    return [
      { key: "dining", label: "Dining" },
      { key: "travel", label: "Travel" },
      { key: "lifestyle", label: "Lifestyle" },
      { key: "shopping", label: "Shopping" },
      { key: "other", label: "Other" },
    ];
  },

  getPtmInfo() {
    return {
      name: "PTM Marketing & Consulting",
      description:
        "PTM powers nationwide dining, travel, hotel, and lifestyle discounts for Sexy Soul Living members.",
      website: "https://ptm.example.com", // placeholder
      note: "All PTM-powered offers are marked with source = 'ptm' in the API.",
    };
  },

  // ---------- USER FACING ----------

  async listOffersForUser(
    userTier: MembershipTier,
    filters: DiscountFilterOptions
  ) {
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 20;

    const query: Record<string, any> = {};

    // Default: only active offers
    if (filters.activeOnly !== false) {
      query.isActive = true;
    }

    if (filters.category) {
      query.category = filters.category;
    }

    if (filters.source) {
      query.source = filters.source;
    }

    // Simple validity handling (you can make this stricter later)
    // If validFrom/validTo are set, client can further filter by date if needed.

    const [offers, total] = await Promise.all([
      DiscountOffer.find(query)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      DiscountOffer.countDocuments(query),
    ]);

    const items = offers.map((offer) =>
      this.mapOfferWithUnlock(offer, userTier)
    );

    return {
      items,
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    };
  },

  async listNearbyOffersForUser(
    userTier: MembershipTier,
    nearby: NearbyFilterOptions,
    filters: Omit<DiscountFilterOptions, "page" | "limit">
  ) {
    const { lat, lng, radiusKm } = nearby;

    const query: Record<string, any> = {
      locations: {
        $near: {
          $geometry: {
            type: "Point",
            coordinates: [lng, lat],
          },
          $maxDistance: radiusKm * 1000, // meters
        },
      },
    };

    if (filters.activeOnly !== false) {
      query.isActive = true;
    }

    if (filters.category) {
      query.category = filters.category;
    }

    if (filters.source) {
      query.source = filters.source;
    }

    const offers = await DiscountOffer.find(query).limit(100); // cap for safety
    const items = offers.map((offer) =>
      this.mapOfferWithUnlock(offer, userTier)
    );

    return {
      items,
      total: items.length,
      page: 1,
      limit: items.length,
      pages: 1,
    };
  },

  async getOfferForUserById(offerId: string, userTier: MembershipTier) {
    const offer = await DiscountOffer.findById(offerId);
    if (!offer || !offer.isActive) {
      throw new AppError("Discount offer not found", 404);
    }

    return this.mapOfferWithUnlock(offer, userTier);
  },

  async redeemOfferForUser(
    offerId: string,
    userId: string,
    userTier: MembershipTier
  ) {
    const offer = await DiscountOffer.findById(offerId);
    if (!offer || !offer.isActive) {
      throw new AppError("Discount offer not found or inactive", 404);
    }

    const unlocked = isUnlockedForTier(userTier, offer.accessTier);
    if (!unlocked) {
      throw new AppError("Your membership tier cannot redeem this offer", 403);
    }

    await DiscountRedemption.create({
      offer: offer._id,
      user: userId,
      channel: "in-app",
    });

    // Return only what app needs to show vendor
    return {
      offerId: offer._id.toString(),
      merchantName: offer.merchantName,
      title: offer.title,
      description: offer.description,
      terms: offer.terms,
      redemptionType: offer.redemptionType,
      code: offer.code,
      qrCodeUrl: offer.qrCodeUrl,
      url: offer.url,
    };
  },

  // ---------- ADMIN ----------

  async adminListOffers(page = 1, limit = 20, filters: DiscountFilterOptions) {
    const query: Record<string, any> = {};

    if (typeof filters.activeOnly === "boolean") {
      query.isActive = filters.activeOnly;
    }

    if (filters.category) {
      query.category = filters.category;
    }

    if (filters.source) {
      query.source = filters.source;
    }

    const [offers, total] = await Promise.all([
      DiscountOffer.find(query)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      DiscountOffer.countDocuments(query),
    ]);

    return {
      items: offers,
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    };
  },

  async adminCreateOffer(payload: Partial<IDiscountOffer>) {
    if (!payload.title || !payload.merchantName || !payload.category) {
      throw new AppError("title, merchantName and category are required", 400);
    }

    const offer = await DiscountOffer.create({
      title: payload.title,
      merchantName: payload.merchantName,
      category: payload.category,
      description: payload.description,
      terms: payload.terms,
      code: payload.code,
      qrCodeUrl: payload.qrCodeUrl,
      qrCodeKey: payload.qrCodeKey,
      redemptionType: payload.redemptionType ?? "code",
      url: payload.url,
      accessTier: payload.accessTier ?? "paid",
      source: payload.source ?? "ptm",
      isActive: payload.isActive ?? true,
      validFrom: payload.validFrom,
      validTo: payload.validTo,
      locations: payload.locations ?? [],
      tags: payload.tags ?? [],
    });

    return offer;
  },

  async adminUpdateOffer(offerId: string, updates: Partial<IDiscountOffer>) {
    let oldQrKeyToDelete: string | null = null;
    if (updates.qrCodeUrl !== undefined || updates.qrCodeKey !== undefined) {
      const existing = await DiscountOffer.findById(offerId).select(
        "qrCodeUrl qrCodeKey"
      );
      if (!existing) {
        throw new AppError("Discount offer not found", 404);
      }

      const oldKey =
        existing.qrCodeKey || extractS3KeyFromUrl(existing.qrCodeUrl || "");
      const newKey = updates.qrCodeKey ?? existing.qrCodeKey ?? null;

      const urlChanged =
        updates.qrCodeUrl !== undefined && updates.qrCodeUrl !== existing.qrCodeUrl;
      const keyChanged =
        updates.qrCodeKey !== undefined && updates.qrCodeKey !== existing.qrCodeKey;

      if (oldKey && (urlChanged || keyChanged) && newKey !== oldKey) {
        oldQrKeyToDelete = oldKey;
      }
    }

    const offer = await DiscountOffer.findByIdAndUpdate(offerId, updates, {
      new: true,
      runValidators: true,
    });

    if (!offer) {
      throw new AppError("Discount offer not found", 404);
    }

    if (oldQrKeyToDelete) {
      fireAndForgetDelete([oldQrKeyToDelete]);
    }

    return offer;
  },

  async adminDeleteOffer(offerId: string) {
    const existing = await DiscountOffer.findById(offerId).select(
      "qrCodeUrl qrCodeKey"
    );
    if (!existing) {
      throw new AppError("Discount offer not found", 404);
    }

    const key =
      existing.qrCodeKey || extractS3KeyFromUrl(existing.qrCodeUrl || "");

    await DiscountOffer.findByIdAndDelete(offerId);

    if (key) {
      fireAndForgetDelete([key]);
    }

    return { deleted: true };
  },

  async adminGetOfferById(offerId: string) {
    const offer = await DiscountOffer.findById(offerId);
    if (!offer) {
      throw new AppError("Discount offer not found", 404);
    }
    return offer;
  },

  // ---------- INTERNAL ----------

  mapOfferWithUnlock(offer: IDiscountOffer, userTier: MembershipTier) {
    const unlocked = isUnlockedForTier(userTier, offer.accessTier);
    const obj = offer.toObject();
    return {
      ...obj,
      isUnlocked: unlocked, // for UI badge (locked/unlocked)
    };
  },
};
