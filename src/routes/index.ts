import { Router } from "express";
import { userRouter } from "../modules/user/user.routes";
import { authRouter } from "../modules/auth/auth.routes";
// later: membershipRouter, brokerRouter, eventsRouter, discountRouter, contentRouter

export const router = Router();

router.use("/auth", authRouter);
router.use("/users", userRouter);
