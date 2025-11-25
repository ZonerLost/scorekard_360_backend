"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.router = void 0;
const express_1 = require("express");
const user_routes_1 = require("../modules/user/user.routes");
const auth_routes_1 = require("../modules/auth/auth.routes");
// later: membershipRouter, brokerRouter, eventsRouter, discountRouter, contentRouter
exports.router = (0, express_1.Router)();
exports.router.use("/auth", auth_routes_1.authRouter);
exports.router.use("/users", user_routes_1.userRouter);
