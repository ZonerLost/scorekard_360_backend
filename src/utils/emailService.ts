import nodemailer from "nodemailer";
import { env } from "../config/env";

const transporter = nodemailer.createTransport({
  host: env.smtpHost,
  port: env.smtpPort,
  secure: env.smtpPort === 465, // true for 465, false for 587/25 etc
  auth: {
    user: env.smtpUser,
    pass: env.smtpPass,
  },
});

export const emailService = {
  async sendPasswordResetEmail(to: string, resetUrl: string) {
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
      from: env.smtpFrom,
      to,
      subject,
      html,
    });
  },
};
