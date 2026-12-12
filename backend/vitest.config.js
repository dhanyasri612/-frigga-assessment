import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    // Set environment variables for all tests so env.js validation passes.
    env: {
      NODE_ENV: "test",
      PORT: "5001",
      MONGODB_URI: "mongodb://localhost:27017/test", // overridden by MongoMemoryServer
      CLIENT_URL: "http://localhost:5173",
      JWT_ACCESS_SECRET: "test_secret_at_least_32_characters_long_ok",
      JWT_ACCESS_EXPIRES_IN: "15m",
      REFRESH_TOKEN_DAYS: "7",
      OTP_HASH_SECRET: "test_otp_secret_at_least_32_chars_ok",
      COOKIE_NAME: "connectminds_refresh",
    },
  },
});
