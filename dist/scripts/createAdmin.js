"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// src/scripts/createAdmin.ts
const bcrypt_1 = __importDefault(require("bcrypt"));
const mongoose_1 = require("../db/mongoose");
const user_model_1 = require("../modules/user/user.model");
const logger_1 = require("../config/logger");
async function main() {
    const adminEmail = process.env.ADMIN_EMAIL;
    const adminUsername = process.env.ADMIN_USERNAME;
    const adminPassword = process.env.ADMIN_PASSWORD;
    const adminFullName = process.env.ADMIN_FULL_NAME || "Super Admin";
    if (!adminEmail || !adminUsername || !adminPassword) {
        logger_1.logger.error("Missing ADMIN_EMAIL, ADMIN_USERNAME or ADMIN_PASSWORD in .env");
        process.exit(1);
    }
    await (0, mongoose_1.connectMongo)();
    // Check if admin with this email already exists
    const existingAdmin = await user_model_1.User.findOne({ email: adminEmail, role: "admin" });
    if (existingAdmin) {
        logger_1.logger.info("Admin user already exists:", existingAdmin.email);
        process.exit(0);
    }
    const hashed = await bcrypt_1.default.hash(adminPassword, 10);
    const admin = await user_model_1.User.create({
        fullName: adminFullName,
        email: adminEmail,
        username: adminUsername,
        password: hashed,
        dateOfBirth: new Date("1990-01-01T00:00:00.000Z"), // dummy DOB; change if needed
        role: "admin",
        membershipTier: "vip", // or "paid" if you prefer
    });
    logger_1.logger.info("Admin user created successfully");
    logger_1.logger.info("ID:", admin._id.toString());
    logger_1.logger.info("Email:", admin.email);
    logger_1.logger.info("Username:", admin.username);
    process.exit(0);
}
main().catch((err) => {
    logger_1.logger.error("Failed to create admin user", err);
    process.exit(1);
});
