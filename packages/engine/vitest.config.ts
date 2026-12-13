import { defineConfig } from "vitest/config";

// A test that builds area maps cold runs past the 5 s default when every file runs at once.
export default defineConfig({ test: { testTimeout: 20_000 } });
