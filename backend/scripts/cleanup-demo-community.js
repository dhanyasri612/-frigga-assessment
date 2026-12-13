import mongoose from "mongoose";
import {
  assertSafeDemoTarget,
  resolveDemoMongoTarget,
} from "./demo-seed-safety.js";
import { cleanupDemoCommunity } from "./demo-community-seed.js";

const main = async () => {
  let memoryServer;
  try {
    const targetInfo = assertSafeDemoTarget(
      process.argv.slice(2),
      "--confirm-demo-community-cleanup",
    );
    const target = await resolveDemoMongoTarget(targetInfo.useMemoryDatabase);
    memoryServer = target.memoryServer;
    await mongoose.connect(target.uri);

    const result = await cleanupDemoCommunity();
    console.log(`Demo community cleanup complete: ${JSON.stringify(result)}`);
  } catch (error) {
    const errorName =
      typeof error?.name === "string" ? error.name : "UnknownError";
    console.error(
      `Demo community cleanup failed (${errorName}); configuration values were suppressed.`,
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
