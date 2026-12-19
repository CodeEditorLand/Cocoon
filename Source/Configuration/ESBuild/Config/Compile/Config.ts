/**
 * # Cocoon/Source/Configuration/ESBuild/Config/Compile/Config.ts: ESBuild options for compiling the emitted Target JavaScript.
 *
 * @module Compile/Config
 *
 * ## Contract
 *
 * - `default` `(Current: BuildOptions) -> Promise<BuildOptions>`: merges `await TargetConfig(Current)` with `allowOverwrite: true`, `bundle: true`, `outbase: "Target"`, `plugins: []`, `tsconfig: "Configuration/tsconfig/Target/Compile.json"`, and an `external` list of runtime packages (`@playform/build`, `vscode`, `electron`, `@effect/*`, `@grpc/*`, `google-protobuf`, `protobufjs`, `node:*`).
 * - `MUST` not concatenate arrays (mechanism: `deepmergeCustom({ mergeArrays: false })`), so the compile `external` list replaces the target one.
 *
 * ## Limits
 *
 * - Does not resolve the `tsconfig` path or check that each `external` entry exists.
 * - Cast `as unknown as BuildOptions` erases type checking of the merged object.
 * - `Merge` is created by a top-level `await import("deepmerge-ts")`; a rejection fails module load.
 */

import type { BuildOptions } from "esbuild";

import TargetConfig from "../Target/Config.js";

/** Deep-merge helper that replaces arrays instead of concatenating them. */
const Merge = (await import("deepmerge-ts")).deepmergeCustom({
	mergeArrays: false,
});

/** Returns the Target config with the compile overrides merged in. */
export default async (Current: BuildOptions): Promise<BuildOptions> =>
	Merge(await TargetConfig(Current), {
		allowOverwrite: true,
		bundle: true,
		external: [
			"@playform/build",
			"vscode",
			"electron",
			"@effect/*",
			"@grpc/grpc-js",
			"@grpc/proto-loader",
			"google-protobuf",
			"protobufjs",
			"node:*",
		],
		outbase: "Target",
		plugins: [],
		tsconfig: "Configuration/tsconfig/Target/Compile.json",
	}) as unknown as BuildOptions;
