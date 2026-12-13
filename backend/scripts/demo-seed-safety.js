import { env } from "../src/config/env.js";

const LOCAL_MONGO_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);
const ALLOWED_DEMO_DATABASES = new Set([
  "connectminds_dev",
  "connectminds_test",
]);
const ATLAS_CONFIRMATION_FLAGS = new Map([
  ["--confirm-demo-seed", "--confirm-atlas-demo-seed"],
  ["--confirm-demo-user-cleanup", "--confirm-atlas-demo-user-cleanup"],
  ["--confirm-demo-community-seed", "--confirm-atlas-demo-community-seed"],
  ["--confirm-demo-community-cleanup", "--confirm-atlas-demo-community-cleanup"],
  ["--confirm-live-competition-seed", "--confirm-atlas-live-competition-seed"],
  [
    "--confirm-live-competition-cleanup",
    "--confirm-atlas-live-competition-cleanup",
  ],
]);

function parseLocalHosts(authority) {
  const hostList = authority.slice(authority.lastIndexOf("@") + 1);
  return hostList.split(",").map((hostPort) => {
    if (hostPort.startsWith("[")) {
      const closingBracket = hostPort.indexOf("]");
      return closingBracket > 0
        ? hostPort.slice(1, closingBracket).toLowerCase()
        : "";
    }
    return hostPort.split(":")[0].toLowerCase();
  });
}

export function inspectDemoMongoUri(uri) {
  if (typeof uri !== "string") {
    return { scheme: null, databaseName: null, targetType: "unsupported" };
  }

  const schemeMatch = uri.match(/^(mongodb(?:\+srv)?:)\/\//i);
  if (!schemeMatch) {
    return { scheme: null, databaseName: null, targetType: "unsupported" };
  }

  const scheme = schemeMatch[1].slice(0, -1).toLowerCase();
  const remainder = uri.slice(schemeMatch[0].length);
  const authorityEnd = remainder.search(/[/?#]/);
  const authority =
    authorityEnd < 0 ? remainder : remainder.slice(0, authorityEnd);
  const pathAndQuery = authorityEnd < 0 ? "" : remainder.slice(authorityEnd);

  let databaseName = null;
  if (pathAndQuery.startsWith("/")) {
    const databasePath = pathAndQuery.slice(1);
    const databaseEnd = databasePath.search(/[/?#]/);
    const encodedName =
      databaseEnd < 0 ? databasePath : databasePath.slice(0, databaseEnd);
    const pathTail = databaseEnd < 0 ? "" : databasePath.slice(databaseEnd);

    if (encodedName && !pathTail.startsWith("/")) {
      try {
        const decoded = decodeURIComponent(encodedName);
        if (decoded && !decoded.includes("/")) {
          databaseName = decoded;
        }
      } catch {
        databaseName = null;
      }
    }
  }

  const host = authority.slice(authority.lastIndexOf("@") + 1).toLowerCase();
  let targetType = "unsupported";
  if (
    scheme === "mongodb+srv" &&
    !host.includes(",") &&
    /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+mongodb\.net$/.test(host)
  ) {
    targetType = "atlas";
  } else if (scheme === "mongodb") {
    const hosts = parseLocalHosts(authority);
    if (hosts.length > 0 && hosts.every((entry) => LOCAL_MONGO_HOSTS.has(entry))) {
      targetType = "local";
    }
  }

  return { scheme, databaseName, targetType };
}

export function isAllowedDemoDatabaseName(databaseName) {
  return ALLOWED_DEMO_DATABASES.has(databaseName);
}

export function validateDemoTarget(
  args,
  confirmationFlag,
  mongoUri,
  nodeEnvironment,
) {
  const atlasConfirmationFlag = ATLAS_CONFIRMATION_FLAGS.get(confirmationFlag);
  if (!atlasConfirmationFlag) {
    throw new Error("Unsupported demo database operation.");
  }
  const allowedArgs = new Set([
    confirmationFlag,
    atlasConfirmationFlag,
    "--memory",
  ]);
  const unknownArg = args.find((arg) => !allowedArgs.has(arg));
  if (unknownArg) {
    throw new Error(`Unsupported argument: ${unknownArg}`);
  }
  if (!args.includes(confirmationFlag)) {
    throw new Error(`Explicit confirmation required: ${confirmationFlag}`);
  }
  if (!["development", "test"].includes(nodeEnvironment)) {
    throw new Error("Set NODE_ENV explicitly to development or test.");
  }

  const useMemoryDatabase = args.includes("--memory");
  if (useMemoryDatabase) {
    if (nodeEnvironment !== "test") {
      throw new Error("--memory is allowed only when NODE_ENV=test.");
    }
    if (args.includes(atlasConfirmationFlag)) {
      throw new Error("Atlas confirmation cannot be used with --memory.");
    }
    return { useMemoryDatabase, targetType: "memory", databaseName: null };
  }

  const target = inspectDemoMongoUri(mongoUri);
  if (!target.databaseName) {
    throw new Error(
      "Refusing to connect: the MongoDB URI must contain one explicit database name.",
    );
  }
  if (!isAllowedDemoDatabaseName(target.databaseName)) {
    throw new Error(
      "Refusing to connect: only connectminds_dev or connectminds_test is allowed.",
    );
  }

  if (target.targetType === "atlas") {
    if (!args.includes(atlasConfirmationFlag)) {
      throw new Error(
        `Explicit Atlas confirmation required: ${atlasConfirmationFlag}`,
      );
    }
  } else if (target.targetType === "local") {
    if (args.includes(atlasConfirmationFlag)) {
      throw new Error("Atlas confirmation is only valid for an Atlas target.");
    }
  } else {
    throw new Error(
      "Refusing to connect: use local MongoDB or an Atlas mongodb+srv URI.",
    );
  }

  return {
    useMemoryDatabase,
    targetType: target.targetType,
    databaseName: target.databaseName,
  };
}

export function assertSafeDemoTarget(args, confirmationFlag) {
  return validateDemoTarget(
    args,
    confirmationFlag,
    env.MONGODB_URI,
    process.env.NODE_ENV,
  );
}

export async function resolveDemoMongoTarget(useMemoryDatabase) {
  if (!useMemoryDatabase) {
    return { uri: env.MONGODB_URI, memoryServer: null };
  }

  const { MongoMemoryServer } = await import("mongodb-memory-server");
  const memoryServer = await MongoMemoryServer.create();
  return { uri: memoryServer.getUri(), memoryServer };
}
