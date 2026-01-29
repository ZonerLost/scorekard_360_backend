"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.clampInt = clampInt;
exports.isDuplicateKeyError = isDuplicateKeyError;
exports.isNotificationType = isNotificationType;
exports.isNotificationLevel = isNotificationLevel;
exports.isUserRole = isUserRole;
exports.isMembershipTier = isMembershipTier;
exports.parseOptionalDate = parseOptionalDate;
exports.parseOptionalRecord = parseOptionalRecord;
exports.parseBool = parseBool;
const AppError_1 = require("../../utils/AppError");
const NOTIFICATION_TYPES = [
    "system",
    "membership",
    "broker",
    "event",
    "discount",
    "coaching",
];
const NOTIFICATION_LEVELS = [
    "info",
    "success",
    "warning",
    "error",
];
const USER_ROLES = ["user", "broker", "admin"];
const MEMBERSHIP_TIERS = ["free", "paid", "vip"];
function clampInt(value, def, min, max) {
    const n = Number.parseInt(String(value ?? ""), 10);
    if (Number.isNaN(n))
        return def;
    return Math.max(min, Math.min(max, n));
}
function isDuplicateKeyError(err) {
    if (typeof err !== "object" || err === null)
        return false;
    const code = err.code;
    return typeof code === "number" && code === 11000;
}
function isNotificationType(value) {
    return (typeof value === "string" &&
        NOTIFICATION_TYPES.includes(value));
}
function isNotificationLevel(value) {
    return (typeof value === "string" &&
        NOTIFICATION_LEVELS.includes(value));
}
function isUserRole(value) {
    return typeof value === "string" && USER_ROLES.includes(value);
}
function isMembershipTier(value) {
    return (typeof value === "string" && MEMBERSHIP_TIERS.includes(value));
}
function parseOptionalDate(value) {
    if (value === undefined)
        return undefined;
    if (value === null)
        return null;
    const date = new Date(String(value));
    if (Number.isNaN(date.getTime())) {
        throw new AppError_1.AppError("Invalid expiresAt", 400);
    }
    return date;
}
function parseOptionalRecord(value) {
    if (value === undefined)
        return undefined;
    if (typeof value !== "object" || value === null)
        return undefined;
    if (Array.isArray(value))
        return undefined;
    return value;
}
function parseBool(value) {
    return value === true || value === "true" || value === "1" || value === 1;
}
