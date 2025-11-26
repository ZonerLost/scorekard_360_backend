import { Router } from "express";
import {
  getPlans,
  getMyMembership,
  subscribeToPlan,
  adminGetPlans,
  adminCreatePlan,
  adminUpdatePlan,
} from "./membership.controller";
import { requireAuth, requireAdmin } from "../../middlewares/auth.middleware";

export const membershipRouter = Router();

// PUBLIC
// GET /api/memberships/plans
membershipRouter.get("/plans", getPlans);

// AUTH
membershipRouter.use(requireAuth);

// GET /api/memberships/me
membershipRouter.get("/me", getMyMembership);

// POST /api/memberships/subscribe
membershipRouter.post("/subscribe", subscribeToPlan);

// ADMIN
membershipRouter.get("/admin/plans", requireAdmin, adminGetPlans);
membershipRouter.post("/admin/plans", requireAdmin, adminCreatePlan);
membershipRouter.put("/admin/plans/:id", requireAdmin, adminUpdatePlan);
