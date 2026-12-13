import mongoose from "mongoose";
import {
  assertSafeDemoTarget,
  resolveDemoMongoTarget,
} from "./demo-seed-safety.js";
import { cleanupDemoUsers } from "./demo-user-seed.js";

const main = async () => {
  let memoryServer;
  try {
    const { useMemoryDatabase } = assertSafeDemoTarget(
      process.argv.slice(2),
      "--confirm-demo-user-cleanup",
    );
    const target = await resolveDemoMongoTarget(useMemoryDatabase);
    memoryServer = target.memoryServer;
    await mongoose.connect(target.uri);

    const result = await cleanupDemoUsers();
    console.log(`Removed ${result.deletedCount} seeded demo users.`);
  } catch (error) {
    const errorName =
      typeof error?.name === "string" ? error.name : "UnknownError";
    console.error(
      `Demo user cleanup failed (${errorName}); configuration values were suppressed.`,
    );
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    if (memoryServer) {
      await memoryServer.stop();
    }
  }
};

await main();
