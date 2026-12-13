import { DEMO_COMMUNITY_SEED_TAG } from "../src/constants/demoSeed.js";

export { DEMO_COMMUNITY_SEED_TAG };

const STYLES = [
  {
    title: "A practical mental model",
    description: (topic, practice) =>
      `A concise explanation of ${topic}, with a practical focus on ${practice}.`,
    section: "Concept and trade-offs",
  },
  {
    title: "A step-by-step walkthrough",
    description: (topic, practice) =>
      `A repeatable workflow for applying ${topic} while paying attention to ${practice}.`,
    section: "Walkthrough",
  },
  {
    title: "Lessons from practice",
    description: (topic, practice) =>
      `Field notes on learning ${topic} and avoiding common mistakes around ${practice}.`,
    section: "What changed my approach",
  },
  {
    title: "A small project blueprint",
    description: (topic, practice) =>
      `A small, testable project idea for practicing ${topic} and ${practice}.`,
    section: "Project outline",
  },
  {
    title: "A question for the community",
    description: (topic, practice) =>
      `A concrete discussion prompt about choosing an approach to ${topic} and ${practice}.`,
    section: "Discussion prompt",
  },
  {
    title: "A focused learning guide",
    description: (topic, practice) =>
      `A learning sequence for ${topic}, including checks that make ${practice} easier to evaluate.`,
    section: "Suggested learning sequence",
  },
  {
    title: "Implementation notes",
    description: (topic, practice) =>
      `Implementation notes for ${topic}, with an example centered on ${practice}.`,
    section: "Implementation notes",
  },
  {
    title: "A review checklist",
    description: (topic, practice) =>
      `A review checklist for work involving ${topic} and ${practice}.`,
    section: "Review checklist",
  },
];

const CATEGORIES = [
  {
    key: "ai-ml",
    label: "AI and Machine Learning",
    count: 40,
    tag: "AI/ML",
    skills: ["Machine Learning", "PyTorch", "NLP", "Python", "Model Evaluation"],
    topics: [
      "Preventing data leakage in model evaluation",
      "Choosing a baseline before tuning a model",
      "Calibrating probabilities for classification",
      "Comparing precision and recall for imbalanced data",
      "Reproducible experiments with fixed data splits",
      "Inspecting errors after a strong aggregate score",
      "Building a small text-classification pipeline",
      "Using embeddings for semantic retrieval",
      "Documenting limitations in a model card",
      "Monitoring feature drift after deployment",
    ],
    practices: [
      "separating training decisions from final evaluation",
      "recording the metric that reflects the real cost of errors",
      "keeping preprocessing inside the fitted pipeline",
      "checking representative failure cases before deployment",
    ],
    code: {
      language: "python",
      value:
        "from sklearn.model_selection import train_test_split\n\nX_train, X_test, y_train, y_test = train_test_split(\n    X, y, test_size=0.2, random_state=17, stratify=y\n)",
    },
    github: {
      owner: "pytorch",
      repo: "pytorch",
      description: "PyTorch deep learning framework",
      language: "Python",
    },
    link: {
      title: "PyTorch tutorials",
      url: "https://pytorch.org/tutorials/",
      description: "Official tutorials for building and training PyTorch models.",
    },
  },
  {
    key: "web",
    label: "Web Development",
    count: 40,
    tag: "Web Development",
    skills: ["JavaScript", "React", "Node.js", "CSS", "REST APIs"],
    topics: [
      "Designing resilient fetch flows in the browser",
      "Keeping React state close to its owner",
      "Making keyboard navigation part of component design",
      "Choosing stable identifiers for rendered lists",
      "Handling loading, empty, and error states together",
      "Reducing layout shift in image-heavy pages",
      "Validating API input at the application boundary",
      "Separating route handlers from business rules",
      "Testing a form through its user-visible behavior",
      "Using progressive enhancement for web forms",
    ],
    practices: [
      "making failure states explicit instead of silently ignoring them",
      "keeping interactions usable without a mouse",
      "validating data on both sides of the network boundary",
      "measuring a change before adding another abstraction",
    ],
    code: {
      language: "javascript",
      value:
        "const controller = new AbortController();\nconst response = await fetch(url, { signal: controller.signal });\nif (!response.ok) throw new Error(`Request failed: ${response.status}`);",
    },
    github: {
      owner: "react",
      repo: "react",
      description: "The React JavaScript library",
      language: "JavaScript",
    },
    link: {
      title: "MDN JavaScript guide",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript",
      description: "Reference and guides for the JavaScript language and browser APIs.",
    },
  },
  {
    key: "data-science",
    label: "Data Science",
    count: 30,
    tag: "Data Science",
    skills: ["Pandas", "SQL", "Data Visualization", "Statistics", "Python"],
    topics: [
      "Checking missingness before filling values",
      "Choosing a chart that matches the question",
      "Using SQL window functions for cohort analysis",
      "Separating exploratory work from final reporting",
      "Explaining uncertainty in a data summary",
      "Preventing duplicate rows in multi-table joins",
      "Making notebooks reproducible from a clean kernel",
      "Comparing groups without hiding sample size",
      "Designing useful data-quality checks",
      "Writing a clear analysis handoff",
    ],
    practices: [
      "checking row counts and keys after each transformation",
      "showing units, denominators, and relevant time windows",
      "recording assumptions before interpreting a pattern",
      "making a clean rerun part of the final review",
    ],
    code: {
      language: "python",
      value:
        "summary = (\n    frame.groupby(\"cohort\", dropna=False)[\"outcome\"]\n    .agg([\"count\", \"mean\"])\n    .reset_index()\n)",
    },
    github: {
      owner: "pandas-dev",
      repo: "pandas",
      description: "The pandas data analysis library",
      language: "Python",
    },
    link: {
      title: "pandas user guide",
      url: "https://pandas.pydata.org/docs/user_guide/",
      description: "Official pandas documentation for data manipulation and analysis.",
    },
  },
  {
    key: "cloud-devops",
    label: "Cloud and DevOps",
    count: 25,
    tag: "Cloud/DevOps",
    skills: ["Linux", "Docker", "Kubernetes", "CI/CD", "Cloud Architecture"],
    topics: [
      "Designing useful readiness and liveness probes",
      "Keeping deployment configuration reviewable",
      "Tracing a request across service boundaries",
      "Making CI failures easy to reproduce",
      "Planning graceful shutdown for a service",
    ],
    practices: [
      "distinguishing process health from dependency readiness",
      "making rollback conditions observable before release",
      "limiting permissions to the workload that needs them",
      "testing recovery paths as well as the happy path",
    ],
    code: {
      language: "yaml",
      value:
        "readinessProbe:\n  httpGet:\n    path: /health/ready\n    port: 8080\n  initialDelaySeconds: 5\n  periodSeconds: 10",
    },
    github: {
      owner: "kubernetes",
      repo: "kubernetes",
      description: "Kubernetes container orchestration",
      language: "Go",
    },
    link: {
      title: "Kubernetes documentation",
      url: "https://kubernetes.io/docs/home/",
      description: "Official concepts and task guides for Kubernetes.",
    },
  },
  {
    key: "cybersecurity",
    label: "Cybersecurity",
    count: 20,
    tag: "Cybersecurity",
    skills: ["Threat Modeling", "OWASP", "Network Security", "Identity", "Python"],
    topics: [
      "Turning a threat model into actionable checks",
      "Using parameterized queries for database access",
      "Reviewing authorization on object-level routes",
      "Reducing sensitive data in application logs",
      "Planning a safe dependency update",
    ],
    practices: [
      "starting with assets, trust boundaries, and realistic abuse cases",
      "checking authorization on every read and write path",
      "using safe test fixtures instead of real credentials",
      "recording evidence without exposing sensitive values",
    ],
    code: {
      language: "python",
      value:
        "cursor.execute(\n    \"SELECT id, display_name FROM accounts WHERE id = %s\",\n    (account_id,),\n)",
    },
    github: {
      owner: "OWASP",
      repo: "Top10",
      description: "OWASP Top 10 web application security risks",
      language: "Markdown",
    },
    link: {
      title: "OWASP Cheat Sheet Series",
      url: "https://cheatsheetseries.owasp.org/",
      description: "Practical security guidance maintained by OWASP.",
    },
  },
  {
    key: "programming-dsa",
    label: "Programming and DSA",
    count: 25,
    tag: "Programming/DSA",
    skills: ["Java", "Data Structures", "Algorithms", "Problem Solving", "Testing"],
    topics: [
      "Finding a lower bound with binary search",
      "Choosing a graph traversal for the question",
      "Using a monotonic stack for next-greater values",
      "Recognizing overlapping subproblems",
      "Explaining time and space complexity honestly",
    ],
    practices: [
      "writing down the invariant before changing pointers",
      "testing empty, singleton, and boundary inputs",
      "stating whether complexity includes sorting or preprocessing",
      "separating the proof of correctness from implementation details",
    ],
    code: {
      language: "python",
      value:
        "def lower_bound(values, target):\n    left, right = 0, len(values)\n    while left < right:\n        middle = (left + right) // 2\n        if values[middle] < target:\n            left = middle + 1\n        else:\n            right = middle\n    return left",
    },
    github: {
      owner: "TheAlgorithms",
      repo: "Python",
      description: "Educational Python implementations of algorithms",
      language: "Python",
    },
    link: {
      title: "Python bisect documentation",
      url: "https://docs.python.org/3/library/bisect.html",
      description: "Official documentation for binary-search insertion helpers.",
    },
  },
  {
    key: "ui-ux",
    label: "UI/UX and Accessibility",
    count: 12,
    tag: "UI/UX",
    skills: ["Figma", "Interaction Design", "Prototyping", "Accessibility", "User Research"],
    topics: [
      "Testing information hierarchy with real tasks",
      "Designing visible keyboard focus states",
      "Using error messages that support recovery",
      "Choosing when a dialog is better than a page",
      "Writing interface copy that explains consequences",
      "Checking contrast in real component states",
    ],
    practices: [
      "observing task completion rather than asking only for preferences",
      "keeping focus visible and predictable after an action",
      "making recovery steps specific and close to the error",
      "checking the full state sequence, not only the default screen",
    ],
    code: {
      language: "css",
      value:
        ":focus-visible {\n  outline: 3px solid currentColor;\n  outline-offset: 3px;\n}",
    },
    github: {
      owner: "figma",
      repo: "plugin-typings",
      description: "TypeScript definitions for the Figma plugin API",
      language: "TypeScript",
    },
    link: {
      title: "W3C accessibility standards",
      url: "https://www.w3.org/WAI/standards-guidelines/wcag/",
      description: "W3C guidance and standards for accessible web content.",
    },
  },
  {
    key: "mobile",
    label: "Mobile Development",
    count: 4,
    tag: "Mobile",
    skills: ["Kotlin", "Swift", "React Native", "Mobile UX", "App Testing"],
    topics: [
      "Planning offline behavior before the first network call",
      "Testing app state after an interrupted request",
      "Making touch targets comfortable and discoverable",
      "Keeping platform behavior familiar across screens",
    ],
    practices: [
      "treating connectivity as a changing condition",
      "testing lifecycle transitions as normal user paths",
      "checking touch targets at realistic device sizes",
      "preserving user input when a request fails",
    ],
    code: {
      language: "javascript",
      value:
        "const isReachable = await NetInfo.fetch().then(\n  (state) => Boolean(state.isConnected && state.isInternetReachable)\n);",
    },
    github: {
      owner: "react",
      repo: "react-native",
      description: "React Native framework",
      language: "JavaScript",
    },
    link: {
      title: "React Native documentation",
      url: "https://reactnative.dev/docs/getting-started",
      description: "Official React Native setup and development documentation.",
    },
  },
  {
    key: "databases",
    label: "Databases and Data Modeling",
    count: 4,
    tag: "Databases",
    skills: ["MongoDB", "PostgreSQL", "Data Modeling", "Indexing", "Transactions"],
    topics: [
      "Choosing an index from the query shape",
      "Keeping a schema migration reversible",
      "Using transactions for related state changes",
      "Reviewing document growth before embedding arrays",
    ],
    practices: [
      "checking selectivity and sort order with a real query plan",
      "planning rollback before applying a data transformation",
      "keeping invariants close to the write that enforces them",
      "measuring document growth against database limits",
    ],
    code: {
      language: "javascript",
      value:
        "db.events.createIndex({ accountId: 1, createdAt: -1 });\n// Align the index with the equality filter and sort order.",
    },
    github: {
      owner: "mongodb",
      repo: "mongo",
      description: "MongoDB database server",
      language: "C++",
    },
    link: {
      title: "MongoDB documentation",
      url: "https://www.mongodb.com/docs/",
      description: "Official MongoDB database and driver documentation.",
    },
  },
];

const VIDEO_RESOURCE = {
  title: "A short Creative Commons media sample",
  url: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
  description: "An MDN-hosted CC0 video used to demonstrate the video resource preview.",
};

function makeBody(category, topic, style, ordinal) {
  const practice = category.practices[ordinal % category.practices.length];
  const alternate = category.practices[(ordinal + 1) % category.practices.length];
  const section = style.section;
  const uniqueExample = ordinal + 1;

  return [
    `## ${section}`,
    `${topic} is easier to reason about when the goal and constraints are explicit. Start by writing down what a successful result should do, which inputs can be trusted, and what failure would cost. For this example, focus on ${practice}.`,
    "",
    "## A practical way to work through it",
    `1. Establish a small baseline and record the assumptions that affect the result.`,
    `2. Change one decision at a time, then inspect representative edge cases rather than relying only on an aggregate measure.`,
    `3. Keep the implementation and its verification close together so another contributor can reproduce the reasoning.`,
    "",
    "## Checks worth keeping",
    `Review ${alternate}, include at least one failure-path test, and write down any limitation that the evidence does not resolve. If the result depends on a dataset, runtime, browser, or service, record that context instead of implying it is universal.`,
    "",
    `## Try it`,
    `Use example ${uniqueExample} as a starting point: explain the trade-off in your own words, make one small change, and share what evidence would make you trust the outcome.`,
  ].join("\n");
}

function makeAttachment(category, localIndex, key) {
  const slot = localIndex % 5;
  if (category.key === "programming-dsa" && slot === 0) {
    return {
      id: `${key}-dsa`,
      kind: "dsa",
      title: "Lower-bound search solution",
      language: "python",
      code: category.code.value,
      dsa: {
        problemTitle: "Find the insertion position",
        difficulty: "Easy",
        platform: "Practice exercise",
        approach:
          "Maintain a half-open interval [left, right). Each comparison removes at least half the remaining positions; when the interval is empty, left is the first valid insertion position.",
        timeComplexity: "O(log n)",
        spaceComplexity: "O(1)",
      },
    };
  }
  if (slot === 0) {
    return {
      id: `${key}-video`,
      kind: "video",
      ...VIDEO_RESOURCE,
    };
  }
  if (slot === 1) {
    return {
      id: `${key}-code`,
      kind: "code",
      title: `${category.label} example`,
      description: "A compact illustrative snippet; adapt and test it for your context.",
      language: category.code.language,
      code: category.code.value,
    };
  }
  if (slot === 2) {
    return {
      id: `${key}-link`,
      kind: "link",
      ...category.link,
    };
  }
  if (slot === 3) {
    return {
      id: `${key}-github`,
      kind: "github",
      title: `${category.github.owner}/${category.github.repo}`,
      description: category.github.description,
      url: `https://github.com/${category.github.owner}/${category.github.repo}`,
      github: {
        ...category.github,
        fullName: `${category.github.owner}/${category.github.repo}`,
        htmlUrl: `https://github.com/${category.github.owner}/${category.github.repo}`,
        stars: null,
        forks: null,
        topics: [],
      },
    };
  }
  return {
    id: `${key}-document`,
    kind: "document",
    title: `${category.key}-${String(localIndex + 1).padStart(2, "0")}-learning-notes.txt`,
    description: "Printable notes created with this synthetic knowledge contribution.",
    fileName: `${category.key}-${String(localIndex + 1).padStart(2, "0")}-learning-notes.txt`,
    fileExt: ".txt",
    mimeType: "text/plain; charset=utf-8",
  };
}

export function buildDemoPostDrafts() {
  const drafts = [];
  for (const category of CATEGORIES) {
    for (let localIndex = 0; localIndex < category.count; localIndex += 1) {
      const topic = category.topics[localIndex % category.topics.length];
      const cycle = Math.floor(localIndex / category.topics.length);
      const style =
        STYLES[(localIndex % category.topics.length + cycle * 3) % STYLES.length];
      const key = `${category.key}-${String(localIndex + 1).padStart(3, "0")}`;
      const practice = category.practices[localIndex % category.practices.length];
      const title = `${topic}: ${style.title}`;

      drafts.push({
        key,
        categoryKey: category.key,
        categoryLabel: category.label,
        categoryTag: category.tag,
        authorSkills: category.skills,
        title,
        description: style.description(topic, practice),
        content: makeBody(category, topic, style, localIndex),
        tags: [category.tag, topic.split(" ").slice(0, 3).join(" ").slice(0, 30)],
        postType:
          style.title.includes("walkthrough")
            ? "tutorial"
            : style.title.includes("project")
              ? "project"
              : "knowledge",
        attachment: makeAttachment(category, localIndex, key),
      });
    }
  }
  return drafts;
}

const mcq = (prompt, options, correctOptionIndex, explanation, points = 10) => {
  const rotation =
    [...prompt].reduce((sum, character) => sum + character.charCodeAt(0), 0) %
    options.length;
  return {
    prompt,
    type: "mcq",
    options: [...options.slice(rotation), ...options.slice(0, rotation)],
    correctOptionIndex:
      (correctOptionIndex - rotation + options.length) % options.length,
    explanation,
    points,
  };
};

const coding = (prompt, language, codeStarter, sampleInput, sampleOutput, points = 20) => ({
  prompt,
  type: "coding",
  options: [],
  points,
  language,
  codeStarter,
  sampleInput,
  sampleOutput,
});

export function buildDemoCompetitions(now = new Date()) {
  const start = (dayOffset) => new Date(now.getTime() + dayOffset * 24 * 60 * 60 * 1000);
  const end = (date, minutes) => new Date(date.getTime() + minutes * 60 * 1000);

  const quiz = [
    {
      title: "Web Foundations: Accessible Interfaces",
      type: "quiz",
      difficulty: "beginner",
      topics: ["Web Development", "Accessibility"],
      questions: [
        mcq("Which attribute connects a label to a form control?", ["for matching the control id", "placeholder", "title only", "aria-hidden"], 0, "A label's for value associates it with the control id."),
        mcq("Which key should activate a focused native button?", ["Enter and Space", "Escape only", "Arrow keys only", "Tab"], 0, "Native buttons support Enter and Space activation."),
        mcq("What is the main purpose of an accessible name?", ["Identify a control to assistive technology", "Change its color", "Set its layout width", "Prevent form submission"], 0, "An accessible name communicates a control's purpose."),
        mcq("What should a useful validation error include?", ["What went wrong and how to fix it", "Only a red border", "A stack trace", "A blank dialog"], 0, "Specific corrective guidance supports recovery."),
      ],
    },
    {
      title: "Data Practice: Reliable Analysis",
      type: "quiz",
      difficulty: "intermediate",
      topics: ["Data Science", "Statistics", "SQL"],
      questions: [
        mcq("Why inspect row counts after a join?", ["To detect unexpected duplication or loss", "To improve chart colors", "To remove all nulls", "To skip key validation"], 0, "Row-count checks help reveal join cardinality issues."),
        mcq("Which measure is often useful for a heavily imbalanced classifier?", ["Precision and recall", "Only raw accuracy", "Only training duration", "File size"], 0, "Precision and recall expose different error trade-offs."),
        mcq("What makes an analysis reproducible?", ["Recorded inputs, transformations, and environment", "A screenshot alone", "Random manual edits", "Hiding assumptions"], 0, "Reproducibility requires the steps and context needed to rerun."),
        mcq("When should uncertainty be communicated?", ["When evidence has uncertainty or limited coverage", "Only when results are perfect", "Never", "Only in source code"], 0, "Stating uncertainty helps readers interpret conclusions."),
      ],
    },
    {
      title: "Cloud Operations: Safe Releases",
      type: "quiz",
      difficulty: "intermediate",
      topics: ["Cloud/DevOps", "CI/CD", "Observability"],
      questions: [
        mcq("What does a readiness check normally indicate?", ["Whether a service should receive traffic", "Whether a container image is signed", "Whether a build passed lint", "Whether a database has backups"], 0, "Readiness indicates whether an instance can handle traffic."),
        mcq("Why define a rollback condition before release?", ["It makes recovery decisions consistent", "It removes the need for monitoring", "It guarantees zero incidents", "It prevents code review"], 0, "Predefined signals reduce ambiguity during a release."),
        mcq("What is a useful first step when a deployment fails?", ["Inspect the failing stage and correlated logs", "Delete production data", "Disable all checks", "Repeat without recording evidence"], 0, "Start with evidence tied to the failed deployment stage."),
        mcq("What should a liveness probe avoid?", ["Treating every temporary dependency issue as a dead process", "Using a bounded timeout", "Being observable", "Having a clear purpose"], 0, "A liveness check should not cause needless restart loops."),
      ],
    },
    {
      title: "Secure Engineering: Authorization Checks",
      type: "quiz",
      difficulty: "advanced",
      topics: ["Cybersecurity", "Authorization", "OWASP"],
      questions: [
        mcq("Where should object ownership be checked?", ["On every relevant server-side read and mutation", "Only in the UI", "Only when creating a record", "In a hidden form field"], 0, "Authorization must be enforced by the server on each protected operation."),
        mcq("What is a parameterized query designed to prevent?", ["SQL injection", "Expired certificates", "Slow rendering", "Duplicate CSS"], 0, "Parameters keep input separate from query syntax."),
        mcq("Which is safer for logs?", ["Omit or redact secrets and tokens", "Log all request headers", "Store passwords in plain text", "Include database URIs"], 0, "Sensitive values should not be written to logs."),
        mcq("What should a security test include?", ["Authorized and unauthorized cases", "Only a successful request", "Only UI snapshots", "A hard-coded production account"], 0, "Both permitted and denied behavior need verification."),
      ],
    },
    {
      title: "Algorithms: Complexity and Invariants",
      type: "quiz",
      difficulty: "intermediate",
      topics: ["Programming/DSA", "Algorithms", "Problem Solving"],
      questions: [
        mcq("What is a loop invariant used for?", ["Reasoning about correctness across iterations", "Naming variables", "Measuring network latency", "Choosing a code formatter"], 0, "An invariant states what remains true at each iteration."),
        mcq("What is the time complexity of binary search on a sorted array?", ["O(log n)", "O(n)", "O(n log n)", "O(1) for every input"], 0, "Each comparison halves the remaining search interval."),
        mcq("Which input is valuable in a boundary test?", ["An empty or singleton collection", "Only a large random array", "Only a sorted array of 10,000", "No input"], 0, "Small boundary cases expose off-by-one errors."),
        mcq("When is a hash map commonly useful?", ["For expected constant-time key lookup", "For preserving sorted order automatically", "For constant memory use", "For graph rendering"], 0, "Hash maps provide expected constant-time lookup under typical conditions."),
      ],
    },
    {
      title: "AI/ML Knowledge Challenge: Evaluation",
      type: "quiz",
      difficulty: "advanced",
      topics: ["AI/ML", "Model Evaluation", "Responsible AI"],
      questions: [
        mcq("What is data leakage?", ["Information unavailable at prediction time influences training or evaluation", "A model uses a validation split", "A feature has a readable name", "A dataset is documented"], 0, "Leakage gives a model information it would not have in real use."),
        mcq("Why keep a final test set untouched during model selection?", ["To estimate performance on data not used for decisions", "To make training faster", "To increase the number of features", "To avoid measuring recall"], 0, "Repeatedly tuning on the test set biases the final estimate."),
        mcq("What should accompany a model score?", ["Metric definition, data context, and limitations", "Only a rounded percentage", "A claim of universal accuracy", "No information"], 0, "Context makes the score interpretable."),
        mcq("What can calibration describe?", ["Whether predicted probabilities align with observed frequencies", "Whether the model is open source", "How quickly data is uploaded", "Whether labels are sorted"], 0, "A calibrated probability is meaningful as an estimated likelihood."),
      ],
    },
    {
      title: "AI/ML Knowledge Challenge: Responsible Retrieval",
      type: "quiz",
      difficulty: "intermediate",
      topics: ["AI/ML", "Embeddings", "Information Retrieval"],
      questions: [
        mcq("What does a retrieval system need to return with a grounded answer?", ["References to the source material used", "A fabricated confidence badge", "Unrelated popular links", "Only a model name"], 0, "Source references let readers verify the answer."),
        mcq("Why evaluate retrieval separately from generation?", ["To locate whether failures come from finding sources or composing answers", "To avoid collecting examples", "To remove citations", "To make the system deterministic"], 0, "Separate measures help diagnose retrieval and response quality."),
        mcq("What is a useful first check for a vector search result?", ["Whether retrieved passages are relevant to the query", "Whether all passages have equal length", "Whether the model has a large parameter count", "Whether the UI uses a gradient"], 0, "Relevance should be checked against the actual user question."),
        mcq("How should unsupported answers be handled?", ["State that the available sources do not support an answer", "Invent a citation", "Hide uncertainty", "Return a random passage"], 0, "A grounded system should make evidence gaps explicit."),
      ],
    },
  ];

  const codingChallenges = [
    {
      title: "Coding Challenge: Stream-safe Deduplication",
      type: "coding",
      difficulty: "intermediate",
      topics: ["Programming/DSA", "Hash Maps"],
      questions: [
        coding("Given a sequence of strings, return the first value that appears exactly once, or an empty string if none exists. Preserve input order and explain the expected time and space complexity.", "python", "def first_unique(values):\n    pass", '["a", "b", "a", "c"]', '"b"'),
        coding("Given sorted integers and a target, return the leftmost index containing the target, or -1. Handle duplicate values and empty input.", "javascript", "function leftmostIndex(values, target) {\n  // implement\n}", "[1, 2, 2, 4], 2", "1"),
      ],
    },
    {
      title: "Coding Challenge: Reliable Event Window",
      type: "coding",
      difficulty: "advanced",
      topics: ["Programming/DSA", "Sliding Window"],
      questions: [
        coding("Given a list of non-negative event sizes and a limit, return the length of the longest contiguous window whose sum does not exceed the limit. State any assumptions.", "python", "def longest_window(values, limit):\n    pass", "[2, 1, 3, 2], 4", "2"),
        coding("Given a string, return the length of its longest substring without repeated characters. Include empty and repeated-character cases in your reasoning.", "javascript", "function longestUniqueLength(value) {\n  // implement\n}", '"abca"', "3"),
      ],
    },
    {
      title: "Coding Challenge: Normalize Structured Records",
      type: "coding",
      difficulty: "intermediate",
      topics: ["Programming", "Data Structures"],
      questions: [
        coding("Given records with an id and timestamp, retain the newest record for each id and return the result ordered by timestamp ascending. Define how equal timestamps are handled.", "javascript", "function newestPerId(records) {\n  // implement\n}", '[{"id":"a","timestamp":2},{"id":"a","timestamp":4}]', '[{"id":"a","timestamp":4}]'),
        coding("Given a list of intervals, merge overlapping intervals and return them in ascending start order. Treat touching endpoints consistently and state your convention.", "python", "def merge_intervals(intervals):\n    pass", "[[1, 3], [2, 5], [8, 9]]", "[[1, 5], [8, 9]]"),
      ],
    },
  ];

  return [...quiz, ...codingChallenges].map((competition, index) => {
    const startsAt = start(7 + index);
    return {
      ...competition,
      description:
        competition.type === "coding"
          ? "A practice challenge for explaining an approach, testing boundary cases, and discussing complexity. Submissions are not automatically evaluated by this application."
          : "A short knowledge check with explanations for discussion and self-study.",
      visibility: "public",
      durationMinutes: competition.type === "coding" ? 60 : 20,
      maxAttempts: 1,
      startsAt,
      endsAt: end(startsAt, competition.type === "coding" ? 120 : 60),
      status: "published",
    };
  });
}

export function buildDemoCircles() {
  const definitions = [
    ["Applied ML Reading Room", "Discuss practical machine-learning experiments and responsible evaluation.", "AI/ML", ["Machine Learning", "PyTorch"], ["Model Evaluation", "Responsible AI"]],
    ["Frontend Craft Circle", "Share accessible interface patterns, component design, and performance notes.", "Web Development", ["React", "JavaScript"], ["Accessibility", "Design Systems"]],
    ["Data Storytelling Lab", "Practice turning careful analysis into clear, reproducible explanations.", "Data Science", ["Pandas", "SQL"], ["Data Visualization", "Statistics"]],
    ["Cloud Reliability Workshop", "Compare operational practices for reliable deployments and observability.", "Cloud/DevOps", ["Kubernetes", "Linux"], ["Observability", "CI/CD"]],
    ["Application Security Study Group", "Review secure design, authorization, and practical defensive checks.", "Cybersecurity", ["OWASP", "Threat Modeling"], ["Application Security", "Privacy"]],
    ["Algorithms Practice Table", "Work through algorithmic problems by stating invariants and edge cases.", "Programming/DSA", ["Algorithms", "Data Structures"], ["Problem Solving", "Testing"]],
    ["Inclusive Product Design", "Share research and design decisions that make digital products easier to use.", "UI/UX", ["User Research", "Figma"], ["Inclusive Design", "Usability Testing"]],
    ["Mobile Experience Circle", "Explore resilient mobile flows, testing, and platform-specific interaction.", "Mobile", ["React Native", "Kotlin"], ["Mobile UX", "Offline-first Apps"]],
    ["Data Modeling Exchange", "Discuss schema choices, query patterns, and data integrity trade-offs.", "Databases", ["MongoDB", "PostgreSQL"], ["Data Modeling", "Query Performance"]],
    ["NLP Experiment Notes", "Compare small, reproducible language-processing experiments.", "AI/ML", ["NLP", "Python"], ["Language Models", "Applied Research"]],
    ["React State Patterns", "Share state ownership and form patterns with focused tests.", "Web Development", ["React", "JavaScript"], ["Frontend Performance", "Accessibility"]],
    ["SQL Query Clinic", "Bring query plans and reason about indexes, joins, and aggregation.", "Data Science", ["SQL", "Statistics"], ["Query Performance", "Data Integrity"]],
    ["Platform Automation Circle", "Exchange practical CI/CD and infrastructure-as-code approaches.", "Cloud/DevOps", ["Docker", "CI/CD"], ["Platform Engineering", "Infrastructure as Code"]],
    ["Identity and Access Forum", "Discuss authorization boundaries and safe identity workflows.", "Cybersecurity", ["Identity", "Network Security"], ["Privacy Engineering", "Application Security"]],
    ["Graph Problems Workshop", "Build graph intuition through traversal, invariants, and complexity analysis.", "Programming/DSA", ["Java", "Algorithms"], ["Competitive Programming", "Code Quality"]],
    ["Design Systems Practice", "Compare component contracts, tokens, and accessible interaction states.", "UI/UX", ["Figma", "Prototyping"], ["Design Systems", "Accessibility"]],
    ["Reliable App State", "Explore state transitions and recovery for cross-platform applications.", "Mobile", ["Swift", "App Testing"], ["Mobile Accessibility", "App Releases"]],
    ["Schema Evolution Circle", "Share safe migration plans and ways to verify data invariants.", "Databases", ["Data Modeling", "Transactions"], ["Distributed Storage", "Data Integrity"]],
    ["Practical Retrieval Studies", "Explore retrieval quality, source attribution, and evidence boundaries.", "AI/ML", ["Python", "Machine Learning"], ["Language Models", "Responsible AI"]],
    ["Web Quality Review", "Practice end-to-end checks for forms, routes, and browser behavior.", "Web Development", ["REST APIs", "CSS"], ["Web Accessibility", "Testing"]],
  ];

  return definitions.map(([name, description, category, skills, interests], index) => ({
    key: `circle-${String(index + 1).padStart(2, "0")}`,
    name,
    description,
    category,
    skills,
    interests,
    goals: [`Practice ${skills[0]}`, `Share useful ${category} learning notes`],
    visibility: index % 5 === 4 ? "private" : "public",
  }));
}
