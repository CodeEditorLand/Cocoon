/**
 * # Cocoon/vitest.config.ts: test runner configuration for the Cocoon gates.
 *
 * ## Contract
 *
 * - Runs the `Test` directory test files sequentially (`fileParallelism: false`,
 *   `maxWorkers: 1`, `minWorkers: 1`) so the local HTTP/OTLP/DebugServer gates
 *   do not race under worker contention.
 * - `testTimeout` / `hookTimeout` are 15000 ms to cover the 200 ms OTLP request
 *   timeout retries and the DebugServer readiness poll.
 *
 * ## Limits
 *
 * - Does not configure coverage thresholds; `pnpm test` runs `vitest --run`.
 */

import { defineConfig } from "vitest/config";

export default defineConfig({
	test: {
		fileParallelism: false,

		hookTimeout: 15000,

		include: ["Test/**/*.test.ts"],

		maxWorkers: 1,

		minWorkers: 1,

		testTimeout: 15000,
	},
});
