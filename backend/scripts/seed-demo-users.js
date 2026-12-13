import mongoose from "mongoose";
import {
  assertSafeDemoTarget,
  resolveDemoMongoTarget,
} from "./demo-seed-safety.js";
import {
  getDemoUserPassword,
  seedDemoUsers,
} from "./demo-user-seed.js";

const main = async () => {
  let memoryServer;
  try {
    const { useMemoryDatabase } = assertSafeDemoTarget(
      process.argv.slice(2),
      "--confirm-demo-seed",
    );
    getDemoUserPassword();
    const target = await resolveDemoMongoTarget(useMemoryDatabase);
    memoryServer = target.memoryServer;
    await mongoose.connect(target.uri);

    const result = await seedDemoUsers();
    console.log(
      `Seeded ${result.count} synthetic demo users with ${result.uniqueEmailCount} unique emails.`,
    );
  } catch (error) {
    const errorName =
      typeof error?.name === "string" ? error.name : "UnknownError";
    console.error(
      `Demo user seeding failed (${errorName}); configuration values were suppressed.`,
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
