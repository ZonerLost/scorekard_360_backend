import { Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { successResponse } from "../../utils/apiResponse";
import { AppError } from "../../utils/AppError";
import { AuthRequest } from "../../middlewares/auth.middleware";
import { brokerService } from "./broker.service";
import type { BrokerStatus } from "./broker.model";
import type {
  AdminListBrokersQuery,
  AdminUpdateBrokerStatusInput,
  BrokerApplyInput,
  BrokerReferralsQuery,
} from "./broker.types";

// USER – apply as broker
export const applyAsBroker = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      throw new AppError("Unauthorized", 401);
    }

    const { notes } = req.body as BrokerApplyInput;

    const profile = await brokerService.applyAsBroker(req.user.id, notes);

    res
      .status(201)
      .json(successResponse(profile, "Broker application submitted"));
  }
);

// USER – get my broker profile
export const getMyBrokerProfile = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      throw new AppError("Unauthorized", 401);
    }

    const profile = await brokerService.getBrokerProfileByUser(req.user.id);
    if (!profile) {
      throw new AppError("You are not registered as a broker", 404);
    }

    res.json(successResponse(profile, "Broker profile fetched"));
  }
);

// USER – broker dashboard (summary + recent)
export const getMyBrokerDashboard = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      throw new AppError("Unauthorized", 401);
    }

    const data = await brokerService.getBrokerDashboard(req.user.id);
    res.json(successResponse(data, "Broker dashboard fetched"));
  }
);

// USER – full referrals list
export const getMyBrokerReferrals = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      throw new AppError("Unauthorized", 401);
    }

    const { page = 1, limit = 20 } = req.query as BrokerReferralsQuery;

    const result = await brokerService.getBrokerReferrals(
      req.user.id,
      Number(page) || 1,
      Number(limit) || 20
    );
    res.json(successResponse(result, "Broker referrals fetched"));
  }
);

// ADMIN – list brokers
export const adminListBrokers = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { page = 1, limit = 20, status } =
      req.query as AdminListBrokersQuery;

    const result = await brokerService.adminListBrokers(
      Number(page) || 1,
      Number(limit) || 20,
      status
    );
    res.json(successResponse(result, "Admin: brokers fetched"));
  }
);

// ADMIN – get broker by id
export const adminGetBrokerById = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const broker = await brokerService.adminGetBrokerById(req.params.id);
    if (!broker) {
      throw new AppError("Broker not found", 404);
    }
    res.json(successResponse(broker, "Admin: broker fetched"));
  }
);

// ADMIN – update broker status
export const adminUpdateBrokerStatus = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { status } = req.body as AdminUpdateBrokerStatusInput;

    if (!status || !["pending", "approved", "suspended"].includes(status)) {
      throw new AppError("Invalid broker status", 400);
    }

    const broker = await brokerService.adminUpdateBrokerStatus(
      req.params.id,
      status
    );
    res.json(successResponse(broker, "Admin: broker status updated"));
  }
);
