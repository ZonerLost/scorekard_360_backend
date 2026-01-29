"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.emailService = void 0;
const nodemailer_1 = __importDefault(require("nodemailer"));
const env_1 = require("../config/env");
const transporter = nodemailer_1.default.createTransport({
    host: env_1.env.smtpHost,
    port: env_1.env.smtpPort,
    secure: env_1.env.smtpPort === 465, // true for 465, false for 587/25 etc
    auth: {
        user: env_1.env.smtpUser,
        pass: env_1.env.smtpPass,
    },
});
exports.emailService = {
    async sendPasswordResetEmail(to, resetUrl) {
        const subject = "Reset your SSL account password";
        const html = `
      <p>Hi,</p>
      <p>You requested a password reset for your SSL account.</p>
      <p>Click the link below to reset your password. This link is valid for 15 minutes.</p>
      <p><a href="${resetUrl}" target="_blank">${resetUrl}</a></p>
      <p>If you didn't request this, you can safely ignore this email.</p>
      <p>Best regards,<br/>SSL Support</p>
    `;
        await transporter.sendMail({
            from: env_1.env.smtpFrom,
            to,
            subject,
            html,
        });
    },
};
