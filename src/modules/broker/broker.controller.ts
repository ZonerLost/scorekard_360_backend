import { Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { successResponse } from "../../utils/apiResponse";
import { AppError } from "../../utils/AppError";
import { AuthRequest } from "../../middlewares/auth.middleware";
import { brokerService } from "./broker.service";
import { notificationService } from "../notifications/notification.service";
import { singleParam } from "../../utils/express.utils";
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

    const userId = req.user.id;
    const profileId = profile._id.toString();
    const brokerCode = profile.brokerCode;

    setImmediate(() => {
      notificationService.fireAndForget(
        notificationService.notifyUser(
          userId,
          {
            type: "broker",
            level: "info",
            title: "Broker application received",
            message: "Thanks! We received your application and will review it soon.",
            dedupeKey: `broker:apply:${userId}`,
          },
          { ignoreDuplicate: true }
        ),
        `broker:apply:${userId}`
      );

      notificationService.fireAndForget(
        notificationService.notifyAdmins({
          type: "broker",
          level: "info",
          title: "New broker application",
          message: `New broker application submitted • userId: ${userId} • code: ${brokerCode}`,
          data: { userId, brokerProfileId: profileId, brokerCode },
          dedupeKey: `admin:broker-apply:${profileId}`,
        }),
        `admin:broker-apply:${profileId}`
      );
    });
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
    const brokerId = singleParam(req.params.id);
    const broker = await brokerService.adminGetBrokerById(brokerId);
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
    const brokerId = singleParam(req.params.id);

    if (!status || !["pending", "approved", "suspended"].includes(status)) {
      throw new AppError("Invalid broker status", 400);
    }

    const broker = await brokerService.adminUpdateBrokerStatus(
      brokerId,
      status
    );
    res.json(successResponse(broker, "Admin: broker status updated"));

    const brokerUserField = (broker as unknown as { user?: unknown }).user;
    const brokerUserId =
      brokerUserField &&
      typeof brokerUserField === "object" &&
      brokerUserField !== null &&
      "_id" in brokerUserField
        ? String((brokerUserField as Record<string, unknown>)._id)
        : typeof brokerUserField === "string"
          ? brokerUserField
          : null;

    if (brokerUserId) {
      setImmediate(() => {
        if (status === "approved") {
          notificationService.fireAndForget(
            notificationService.notifyUser(
              brokerUserId,
              {
                type: "broker",
                level: "success",
                title: "Broker approved",
                message: "Congratulations! Your broker application has been approved.",
                dedupeKey: `broker:status:approved:${brokerUserId}:${broker._id.toString()}`,
              },
              { ignoreDuplicate: true }
            ),
            `broker:status:approved:${brokerUserId}:${broker._id.toString()}`
          );
        } else if (status === "suspended") {
          notificationService.fireAndForget(
            notificationService.notifyUser(
              brokerUserId,
              {
                type: "broker",
                level: "warning",
                title: "Broker suspended",
                message: "Your broker account has been suspended. Please contact support if you believe this is a mistake.",
                dedupeKey: `broker:status:suspended:${brokerUserId}:${broker._id.toString()}`,
              },
              { ignoreDuplicate: true }
            ),
            `broker:status:suspended:${brokerUserId}:${broker._id.toString()}`
          );
        }
      });
    }
  }
);
