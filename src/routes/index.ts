import { Router } from "express";
import { userRouter } from "../modules/user/user.routes";
import { authRouter } from "../modules/auth/auth.routes";
import { membershipRouter } from "../modules/membership/membership.routes";
import { brokerRouter } from "../modules/broker/broker.routes";
import { eventsRouter } from "../modules/events/events.routes";
import { discountsRouter } from "../modules/discounts/discounts.routes";
import { coachingRouter } from "../modules/coaching/coaching.routes";
import { notificationsRouter } from "../modules/notifications/notification.routes";
import { uploadsRouter } from "../modules/uploads/uploads.routes";

export const router = Router();

router.use("/auth", authRouter);
router.use("/users", userRouter);
router.use("/memberships", membershipRouter);
router.use("/brokers", brokerRouter);
router.use("/events", eventsRouter);
router.use("/discounts", discountsRouter);
router.use("/coaching", coachingRouter);
router.use("/notifications", notificationsRouter);
router.use("/uploads", uploadsRouter);


