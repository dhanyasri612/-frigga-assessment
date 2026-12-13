import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Unmount between tests so one test's form never bleeds into the next.
afterEach(() => {
  cleanup();
});
