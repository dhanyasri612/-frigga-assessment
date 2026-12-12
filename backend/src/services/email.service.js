import nodemailer from "nodemailer";
import { env } from "../config/env.js";

const transporter = nodemailer.createTransport({
  host: env.EMAIL_HOST,
  port: env.EMAIL_PORT,
  secure: env.EMAIL_PORT === 465,
  auth: {
    user: env.EMAIL_USER,
    pass: env.EMAIL_PASS,
  },
});

export const sendVerificationEmail = async (email, otp) => {
  if (
    !env.EMAIL_HOST ||
    !env.EMAIL_PORT ||
    !env.EMAIL_USER ||
    !env.EMAIL_PASS ||
    !env.EMAIL_FROM
  ) {
    throw new Error("Email service is not configured");
  }

  await transporter.sendMail({
    from: env.EMAIL_FROM,
    to: email,
    subject: "Verify your ConnectMinds account",
    text: `Your ConnectMinds verification code is ${otp}. It expires in 10 minutes.`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 500px; margin: auto;">
        <h2>Welcome to ConnectMinds!</h2>
        <p>Use the verification code below to verify your email address.</p>
        <h1 style="letter-spacing: 8px;">${otp}</h1>
        <p>This code expires in 10 minutes.</p>
        <p>If you did not create this account, you can ignore this email.</p>
      </div>
    `,
  });
};


export const sendPasswordResetEmail = async (email, otp) => {
  if (!env.EMAIL_USER || !env.EMAIL_PASS) {
    throw new Error("Email service is not configured");
  }

  await transporter.sendMail({
    from: env.EMAIL_FROM,
    to: email,
    subject: "ConnectMinds - Password Reset OTP",
    text: `Your ConnectMinds password reset OTP is ${otp}. It expires in 10 minutes. If you did not request this, please ignore this email.`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 500px; margin: auto;">
        <h2>Reset your ConnectMinds password</h2>
        <p>Use the following OTP to reset your password:</p>
        <h1 style="letter-spacing: 8px;">${otp}</h1>
        <p>This OTP expires in 10 minutes.</p>
        <p>If you did not request a password reset, please ignore this email.</p>
      </div>
    `,
  });
};
