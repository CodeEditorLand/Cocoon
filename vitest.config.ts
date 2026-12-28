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

import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

export default defineConfig({
	// Resolve the canonical Common functions from their authored TypeScript
	// source so tests do not depend on a built `Common/Target` tree.
	resolve: {
		alias: {
			"@codeeditorland/common/Target/Function": fileURLToPath(
				new URL("../Common/TypeScript/Function", import.meta.url),
			),
			"@codeeditorland/common/Generated": fileURLToPath(
				new URL("../Common/TypeScript/Generated", import.meta.url),
			),
		},
	},

	test: {
		fileParallelism: false,

		hookTimeout: 15000,

		include: ["Test/**/*.test.ts"],

		maxWorkers: 1,

		minWorkers: 1,

		testTimeout: 15000,
	},
});
