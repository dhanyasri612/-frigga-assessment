import { randomInt, createHmac, timingSafeEqual } from "node:crypto";

import { env } from "../config/env.js";

// Generate a cryptographically secure 6-digit OTP
export const generateOTP = () => {
  return randomInt(100000, 1000000).toString();
};

// Create a keyed hash of the OTP
export const hashOTP = (otp) => {
  return createHmac("sha256", env.OTP_HASH_SECRET).update(otp).digest("hex");
};

// Verify entered OTP against stored hash
export const verifyOTP = (enteredOTP, storedHash) => {
  const enteredHash = hashOTP(enteredOTP);

  const enteredBuffer = Buffer.from(enteredHash, "hex");
  const storedBuffer = Buffer.from(storedHash, "hex");

  if (enteredBuffer.length !== storedBuffer.length) {
    return false;
  }

  return timingSafeEqual(enteredBuffer, storedBuffer);
};
