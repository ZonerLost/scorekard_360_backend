// src/scripts/createAdmin.ts
import bcrypt from "bcrypt";
import { connectMongo } from "../db/mongoose";
import { env } from "../config/env";
import { User } from "../modules/user/user.model";
import { logger } from "../config/logger";

async function main() {
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminUsername = process.env.ADMIN_USERNAME;
  const adminPassword = process.env.ADMIN_PASSWORD;
  const adminFullName = process.env.ADMIN_FULL_NAME || "Super Admin";

  if (!adminEmail || !adminUsername || !adminPassword) {
    logger.error(
      "Missing ADMIN_EMAIL, ADMIN_USERNAME or ADMIN_PASSWORD in .env"
    );
    process.exit(1);
  }

  await connectMongo();

  // Check if admin with this email already exists
  const existingAdmin = await User.findOne({ email: adminEmail, role: "admin" });

  if (existingAdmin) {
    logger.info("Admin user already exists:", existingAdmin.email);
    process.exit(0);
  }

  const hashed = await bcrypt.hash(adminPassword, 10);

  const admin = await User.create({
    fullName: adminFullName,
    email: adminEmail,
    username: adminUsername,
    password: hashed,
    dateOfBirth: new Date("1990-01-01T00:00:00.000Z"), // dummy DOB; change if needed
    role: "admin",
    membershipTier: "vip", // or "paid" if you prefer
  });

  logger.info("Admin user created successfully");
  logger.info("ID:", admin._id.toString());
  logger.info("Email:", admin.email);
  logger.info("Username:", admin.username);

  process.exit(0);
}

main().catch((err) => {
  logger.error("Failed to create admin user", err);
  process.exit(1);
});
