"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminUpdateBrokerStatus = exports.adminGetBrokerById = exports.adminListBrokers = exports.getMyBrokerReferrals = exports.getMyBrokerDashboard = exports.getMyBrokerProfile = exports.applyAsBroker = void 0;
const asyncHandler_1 = require("../../utils/asyncHandler");
const apiResponse_1 = require("../../utils/apiResponse");
const AppError_1 = require("../../utils/AppError");
const broker_service_1 = require("./broker.service");
const notification_service_1 = require("../notifications/notification.service");
// USER – apply as broker
exports.applyAsBroker = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user) {
        throw new AppError_1.AppError("Unauthorized", 401);
    }
    const { notes } = req.body;
    const profile = await broker_service_1.brokerService.applyAsBroker(req.user.id, notes);
    res
        .status(201)
        .json((0, apiResponse_1.successResponse)(profile, "Broker application submitted"));
    const userId = req.user.id;
    const profileId = profile._id.toString();
    const brokerCode = profile.brokerCode;
    setImmediate(() => {
        notification_service_1.notificationService.fireAndForget(notification_service_1.notificationService.notifyUser(userId, {
            type: "broker",
            level: "info",
            title: "Broker application received",
            message: "Thanks! We received your application and will review it soon.",
            dedupeKey: `broker:apply:${userId}`,
        }, { ignoreDuplicate: true }), `broker:apply:${userId}`);
        notification_service_1.notificationService.fireAndForget(notification_service_1.notificationService.notifyAdmins({
            type: "broker",
            level: "info",
            title: "New broker application",
            message: `New broker application submitted • userId: ${userId} • code: ${brokerCode}`,
            data: { userId, brokerProfileId: profileId, brokerCode },
            dedupeKey: `admin:broker-apply:${profileId}`,
        }), `admin:broker-apply:${profileId}`);
    });
});
// USER – get my broker profile
exports.getMyBrokerProfile = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user) {
        throw new AppError_1.AppError("Unauthorized", 401);
    }
    const profile = await broker_service_1.brokerService.getBrokerProfileByUser(req.user.id);
    if (!profile) {
        throw new AppError_1.AppError("You are not registered as a broker", 404);
    }
    res.json((0, apiResponse_1.successResponse)(profile, "Broker profile fetched"));
});
// USER – broker dashboard (summary + recent)
exports.getMyBrokerDashboard = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user) {
        throw new AppError_1.AppError("Unauthorized", 401);
    }
    const data = await broker_service_1.brokerService.getBrokerDashboard(req.user.id);
    res.json((0, apiResponse_1.successResponse)(data, "Broker dashboard fetched"));
});
// USER – full referrals list
exports.getMyBrokerReferrals = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user) {
        throw new AppError_1.AppError("Unauthorized", 401);
    }
    const { page = 1, limit = 20 } = req.query;
    const result = await broker_service_1.brokerService.getBrokerReferrals(req.user.id, Number(page) || 1, Number(limit) || 20);
    res.json((0, apiResponse_1.successResponse)(result, "Broker referrals fetched"));
});
// ADMIN – list brokers
exports.adminListBrokers = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const { page = 1, limit = 20, status } = req.query;
    const result = await broker_service_1.brokerService.adminListBrokers(Number(page) || 1, Number(limit) || 20, status);
    res.json((0, apiResponse_1.successResponse)(result, "Admin: brokers fetched"));
});
// ADMIN – get broker by id
exports.adminGetBrokerById = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const broker = await broker_service_1.brokerService.adminGetBrokerById(req.params.id);
    if (!broker) {
        throw new AppError_1.AppError("Broker not found", 404);
    }
    res.json((0, apiResponse_1.successResponse)(broker, "Admin: broker fetched"));
});
// ADMIN – update broker status
exports.adminUpdateBrokerStatus = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const { status } = req.body;
    if (!status || !["pending", "approved", "suspended"].includes(status)) {
        throw new AppError_1.AppError("Invalid broker status", 400);
    }
    const broker = await broker_service_1.brokerService.adminUpdateBrokerStatus(req.params.id, status);
    res.json((0, apiResponse_1.successResponse)(broker, "Admin: broker status updated"));
    const brokerUserField = broker.user;
    const brokerUserId = brokerUserField &&
        typeof brokerUserField === "object" &&
        brokerUserField !== null &&
        "_id" in brokerUserField
        ? String(brokerUserField._id)
        : typeof brokerUserField === "string"
            ? brokerUserField
            : null;
    if (brokerUserId) {
        setImmediate(() => {
            if (status === "approved") {
                notification_service_1.notificationService.fireAndForget(notification_service_1.notificationService.notifyUser(brokerUserId, {
                    type: "broker",
                    level: "success",
                    title: "Broker approved",
                    message: "Congratulations! Your broker application has been approved.",
                    dedupeKey: `broker:status:approved:${brokerUserId}:${broker._id.toString()}`,
                }, { ignoreDuplicate: true }), `broker:status:approved:${brokerUserId}:${broker._id.toString()}`);
            }
            else if (status === "suspended") {
                notification_service_1.notificationService.fireAndForget(notification_service_1.notificationService.notifyUser(brokerUserId, {
                    type: "broker",
                    level: "warning",
                    title: "Broker suspended",
                    message: "Your broker account has been suspended. Please contact support if you believe this is a mistake.",
                    dedupeKey: `broker:status:suspended:${brokerUserId}:${broker._id.toString()}`,
                }, { ignoreDuplicate: true }), `broker:status:suspended:${brokerUserId}:${broker._id.toString()}`);
            }
        });
    }
});
