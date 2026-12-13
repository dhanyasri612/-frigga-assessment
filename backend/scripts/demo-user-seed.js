import User from "../src/models/User.js";
import { hashPassword } from "../src/utils/password.js";

export const DEMO_USER_SEED_TAG = "connectminds-demo-users-v1";
export const DEMO_USER_COUNT = 100;

const GIVEN_NAMES = [
  "Ari",
  "Mira",
  "Jules",
  "Niko",
  "Sora",
  "Tavi",
  "Remy",
  "Elian",
  "Noor",
  "Kavi",
];

const FICTIONAL_SURNAMES = [
  "Solhaven",
  "Veyra",
  "Northstar",
  "Cinderfall",
  "Morrowfield",
  "Quillstone",
  "Valecrest",
  "Asterwyn",
  "Brightmere",
  "Cloudspire",
];

const LEVELS = ["beginner", "intermediate", "advanced", "expert"];

const DOMAINS = [
  {
    name: "AI/ML",
    skills: ["Python", "PyTorch", "Machine Learning", "NLP", "Model Evaluation"],
    interests: ["Responsible AI", "Language Models", "Applied Research"],
    goals: ["Build an explainable classifier", "Learn model deployment", "Compare retrieval methods"],
    teaching: ["Model evaluation", "Text classification", "Responsible AI basics"],
  },
  {
    name: "Web Development",
    skills: ["JavaScript", "React", "Node.js", "CSS", "REST APIs"],
    interests: ["Design Systems", "Web Accessibility", "Frontend Performance"],
    goals: ["Build accessible interfaces", "Improve API design", "Explore full-stack patterns"],
    teaching: ["React fundamentals", "Accessible UI", "REST API integration"],
  },
  {
    name: "Data Science",
    skills: ["Python", "Pandas", "SQL", "Data Visualization", "Statistics"],
    interests: ["Data Storytelling", "Experiment Design", "Open Data"],
    goals: ["Improve statistical reasoning", "Build clear dashboards", "Practice reproducible analysis"],
    teaching: ["Exploratory analysis", "Data visualization", "SQL for analysis"],
  },
  {
    name: "Cloud/DevOps",
    skills: ["Linux", "Docker", "Kubernetes", "CI/CD", "Cloud Architecture"],
    interests: ["Platform Engineering", "Observability", "Infrastructure as Code"],
    goals: ["Automate a deployment pipeline", "Learn reliable scaling", "Improve service monitoring"],
    teaching: ["Container basics", "CI/CD workflows", "Cloud cost awareness"],
  },
  {
    name: "Cybersecurity",
    skills: ["Threat Modeling", "OWASP", "Network Security", "Python", "Identity"],
    interests: ["Application Security", "Privacy Engineering", "Security Education"],
    goals: ["Practice secure design reviews", "Learn incident response", "Improve identity controls"],
    teaching: ["Threat modeling", "Web security basics", "Secure authentication"],
  },
  {
    name: "UI/UX",
    skills: ["Figma", "Interaction Design", "Prototyping", "Accessibility", "User Research"],
    interests: ["Inclusive Design", "Design Systems", "Usability Testing"],
    goals: ["Run a usability study", "Improve information hierarchy", "Design accessible components"],
    teaching: ["Interaction patterns", "Usability testing", "Accessible design"],
  },
  {
    name: "Programming/DSA",
    skills: ["Java", "Data Structures", "Algorithms", "Problem Solving", "Testing"],
    interests: ["Algorithmic Thinking", "Code Quality", "Competitive Programming"],
    goals: ["Practice graph problems", "Improve complexity analysis", "Write clearer tests"],
    teaching: ["Data structures", "Algorithm analysis", "Problem decomposition"],
  },
  {
    name: "Mobile Development",
    skills: ["Kotlin", "Swift", "React Native", "Mobile UX", "App Testing"],
    interests: ["Offline-first Apps", "Mobile Accessibility", "Cross-platform Tools"],
    goals: ["Build a reliable mobile flow", "Learn app release practices", "Improve mobile testing"],
    teaching: ["Mobile UI patterns", "App state management", "Mobile testing"],
  },
  {
    name: "Databases",
    skills: ["MongoDB", "PostgreSQL", "Data Modeling", "Indexing", "Transactions"],
    interests: ["Query Performance", "Data Integrity", "Distributed Storage"],
    goals: ["Design a resilient schema", "Learn query optimization", "Practice migration planning"],
    teaching: ["Data modeling", "Index selection", "Transaction basics"],
  },
  {
    name: "Game Development",
    skills: ["C#", "Unity", "Game Physics", "Prototyping", "3D Math"],
    interests: ["Gameplay Systems", "Procedural Design", "Accessible Games"],
    goals: ["Build a small playable prototype", "Learn game architecture", "Improve game feel"],
    teaching: ["Gameplay prototyping", "Game loops", "Introductory 3D math"],
  },
];

const rotate = (values, offset) =>
  values.map((_, index) => values[(index + offset) % values.length]);

export function buildDemoUserRecords() {
  return Array.from({ length: DEMO_USER_COUNT }, (_, index) => {
    const domainIndex = Math.floor(index / GIVEN_NAMES.length);
    const nameIndex = index % GIVEN_NAMES.length;
    const domain = DOMAINS[domainIndex];
    const name = `${GIVEN_NAMES[nameIndex]} ${FICTIONAL_SURNAMES[domainIndex]} Demo`;
    const teachingTopics = rotate(domain.teaching, nameIndex % domain.teaching.length);
    const learningGoals = rotate(domain.goals, nameIndex % domain.goals.length);

    return {
      name,
      email: `demo.user.${String(index + 1).padStart(3, "0")}@example.test`,
      role: "user",
      isEmailVerified: true,
      accountStatus: "active",
      seedTag: DEMO_USER_SEED_TAG,
      profile: {
        bio: `Fictional demo contributor focused on ${domain.name}. Shares practical guidance on ${teachingTopics[0]} and is learning ${learningGoals[0]}.`,
        skills: rotate(domain.skills, nameIndex % domain.skills.length),
        interests: rotate(domain.interests, nameIndex % domain.interests.length),
        learningGoals,
        teachingTopics,
        expertiseLevels: teachingTopics.map((topic, topicIndex) => ({
          topic,
          level: LEVELS[(nameIndex + topicIndex) % LEVELS.length],
        })),
      },
    };
  });
}

export function getDemoUserPassword(password = process.env.DEMO_USER_PASSWORD) {
  const byteLength =
    typeof password === "string" ? Buffer.byteLength(password, "utf8") : 0;
  if (
    typeof password !== "string" ||
    byteLength < 20 ||
    byteLength > 72 ||
    password.trim() !== password
  ) {
    throw new Error(
      "Set DEMO_USER_PASSWORD to a unique value between 20 and 72 UTF-8 bytes before seeding.",
    );
  }
  return password;
}

export async function seedDemoUsers() {
  const demoPassword = getDemoUserPassword();
  const records = buildDemoUserRecords();
  const emails = records.map((record) => record.email);
  const names = records.map((record) => record.name);

  if (
    emails.length !== DEMO_USER_COUNT ||
    new Set(emails).size !== DEMO_USER_COUNT ||
    new Set(names).size !== DEMO_USER_COUNT
  ) {
    throw new Error("Demo user data must contain 100 unique names and emails.");
  }

  const collision = await User.exists({
    email: { $in: emails },
    seedTag: { $ne: DEMO_USER_SEED_TAG },
  });
  if (collision) {
    throw new Error(
      "A demo email is already owned by an unseeded account; no records were changed.",
    );
  }

  const password = await hashPassword(demoPassword);
  const recordsWithPassword = records.map((record) => ({
    ...record,
    password,
  }));
  await Promise.all(
    recordsWithPassword.map((record) => new User(record).validate()),
  );

  const operations = recordsWithPassword.map((record) => ({
    updateOne: {
      filter: { email: record.email, seedTag: DEMO_USER_SEED_TAG },
      update: { $setOnInsert: record },
      upsert: true,
    },
  }));

  await User.bulkWrite(operations, { ordered: true });

  const count = await User.countDocuments({ seedTag: DEMO_USER_SEED_TAG });
  const uniqueEmailCount = (
    await User.distinct("email", { seedTag: DEMO_USER_SEED_TAG })
  ).length;
  if (count !== DEMO_USER_COUNT || uniqueEmailCount !== DEMO_USER_COUNT) {
    throw new Error(
      `Seed verification failed: expected 100 users and unique emails, found ${count} users and ${uniqueEmailCount} emails.`,
    );
  }

  return { count, uniqueEmailCount };
}

export async function cleanupDemoUsers() {
  const result = await User.deleteMany({ seedTag: DEMO_USER_SEED_TAG });
  return { deletedCount: result.deletedCount };
}

export function getDemoUserEmail(index = 1) {
  if (!Number.isInteger(index) || index < 1 || index > DEMO_USER_COUNT) {
    throw new RangeError(`Demo user index must be between 1 and ${DEMO_USER_COUNT}.`);
  }
  return `demo.user.${String(index).padStart(3, "0")}@example.test`;
}
