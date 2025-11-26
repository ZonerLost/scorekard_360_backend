import { Router } from "express";
import {
  applyAsBroker,
  getMyBrokerProfile,
  getMyBrokerDashboard,
  getMyBrokerReferrals,
  adminListBrokers,
  adminGetBrokerById,
  adminUpdateBrokerStatus,
} from "./broker.controller";
import { requireAuth, requireAdmin } from "../../middlewares/auth.middleware";

export const brokerRouter = Router();

// All broker routes require auth
brokerRouter.use(requireAuth);

// User routes
// POST /api/brokers/apply
brokerRouter.post("/apply", applyAsBroker);

// GET /api/brokers/me
brokerRouter.get("/me", getMyBrokerProfile);

// GET /api/brokers/me/dashboard
brokerRouter.get("/me/dashboard", getMyBrokerDashboard);

// GET /api/brokers/me/referrals?page=1&limit=20
brokerRouter.get("/me/referrals", getMyBrokerReferrals);

// Admin routes
// GET /api/brokers/admin?status=approved&page=1&limit=20
brokerRouter.get("/admin", requireAdmin, adminListBrokers);

// GET /api/brokers/admin/:id
brokerRouter.get("/admin/:id", requireAdmin, adminGetBrokerById);

// PATCH /api/brokers/admin/:id/status
brokerRouter.patch("/admin/:id/status", requireAdmin, adminUpdateBrokerStatus);
