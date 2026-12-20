/**
 * # Cocoon/Source/Configuration/ESBuild/Config/Target/Config.ts: ESBuild options for the Cocoon Target build.
 *
 * @module Target/Config
 *
 * ## Contract
 *
 * - `default` async `(Current: BuildOptions) -> Promise<BuildOptions>`:
 *   deep-merges `Config/Base/Config` with target overrides - `outdir: "Target"`,
 *   `outbase: "Source"`, `platform: "node"`, `bundle: Environment.Bundle`,
 *   `treeShaking: !Environment.On`, `define` = `ResolveDefines(process.env)`
 *   plus the `CocoonEsbuildDefine` JSON blob and the Cocoon variant defines
 *   (`__LAND_COCOON_VARIANT__`, `__LAND_COCOON_BUILD__`,
 *   `__LAND_COCOON_HOSTING__`, `__LAND_COCOON_TRANSPORT__` from
 *   `Source/Variants.ts`), `entryPoints` from
 *   `@playform/build/Target/Function/Entry.js` for `Source/Configuration/*`.
 * - Production adds `"console"` to `drop`; the base config supplies
 *   `"debugger"`, so the merged production `drop` is `["debugger", "console"]`
 *   (deepmerge concatenates arrays) and development is `[]`.
 * - `Environment.Bundle` adds `packages: "external"` and the external list
 *   (`@playform/build`, `vscode`, `electron`, `@effect/*`, `@grpc/*`,
 *   `google-protobuf`, `protobufjs`, `node:*`).
 * - `Environment.Compile` appends the `Compile` plugin, which runs
 *   `Build '<out>' --ESBuild Configuration/ESBuild/Config/CompileConfig.js
 *   --TypeScript Configuration/tsconfig/Target/Compile.json` for every emitted
 *   `.js` file.
 *
 * ## Limits
 *
 * - Malformed `CocoonEsbuildDefine` JSON silently becomes `{}`.
 * - `Current.plugins` is merged with `deepmerge` (arrays concatenate), and the
 *   final object is cast `as unknown as BuildOptions`.
 * - Resolves `@playform/build` at call time and does not verify `tsconfig` or
 *   that emitted files exist; a missing workspace package fails the call.
 */

import { deepmerge } from "deepmerge-ts";

import type { BuildOptions } from "esbuild";

import * as Environment from "../../Constant/Environment/Constant.js";
import {
	BuildMode,
	ContentVariant,
	HostingFor,
	TransportFor,
} from "../../../Variants.js";
import { ResolveDefines } from "@codeeditorland/wind/Configuration/Defines.js";

import BaseConfig from "../Base/Config.js";

// Tier:*:Resolution - CocoonEsbuildDefine is exported by Maintain/Debug/Build.sh
// as a JSON blob of `__LandTier_<Name>__` keys. Each value is already
// JSON-stringified, the exact shape esbuild expects for `define`.
const TierDefines = (() => {
	const Raw = process.env["CocoonEsbuildDefine"];
	if (!Raw) return {};
	try {
		return JSON.parse(Raw) as Record<string, string>;
	} catch {
		return {};
	}
})();

export default async function TargetConfig(
	Current: BuildOptions,
): Promise<BuildOptions> {

	const Merged = deepmerge(BaseConfig, {
		outdir: "Target",
		bundle: Environment.Bundle,
		// BaseConfig already drops "debugger" in production; deepmerge
		// concatenates the arrays, so only "console" is added here.
		drop: Environment.On ? [] : ["console"],
		// The shared vocabulary (`__DEV__`, `__INCREMENT__`, ...) is generated
		// from `Common/.../Build/Define.rs`; `TierDefines` stays local because
		// its `__LandTier_<Name>__` names are built by Maintain/Debug/Build.sh.
		define: {
			...ResolveDefines(process.env),
			...TierDefines,
			__LAND_COCOON_BUILD__: JSON.stringify(BuildMode(process.env)),
			__LAND_COCOON_HOSTING__: JSON.stringify(HostingFor().Name),
			__LAND_COCOON_TRANSPORT__: JSON.stringify(TransportFor().Name),
			__LAND_COCOON_VARIANT__: JSON.stringify(ContentVariant(process.env)),
		},
		treeShaking: !Environment.On,
		entryPoints: (
			await import("@playform/build/Target/Function/Entry.js")
		).default(Current, ["Source/Configuration/*"]),
		platform: "node",
		outbase: "Source",
		...(Environment.Bundle
			? {
					packages: "external" as const,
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
				}
			: {}),
		plugins: Environment.Compile
			? deepmerge(Current.plugins || [], [
					{
						name: "Compile",
						setup({ onEnd }: any) {
							onEnd(async ({ metafile }: any) => {
								const _Output = metafile?.outputs;
								for (const Output in _Output) {
									if (
										Object.prototype.hasOwnProperty.call(
											_Output,
											Output,
										)
									) {
										if (Output.endsWith(".js")) {
											(
												await import("@playform/build/Target/Function/Exec.js")
											).default(
												`Build '${Output}' \
											--ESBuild Configuration/ESBuild/Config/CompileConfig.js \
											--TypeScript Configuration/tsconfig/Target/Compile.json`,
											);
										}
									}
								}
							});
						},
					},
				])
			: [],
	});

	return Merged as unknown as BuildOptions;
}