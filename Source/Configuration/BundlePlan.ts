/**
 * # Cocoon/Source/Configuration/BundlePlan.ts: bundle inputs and defines for one Cocoon variant.
 *
 * @module Configuration/BundlePlan
 *
 * ## Contract
 *
 * - `node Configuration/BundlePlan.js <Variant> <DefineFile> <TargetFile>
 *   <On>`: computes `BundleTarget(env)` for the selected content variant and
 *   writes the define table (tier defines from `CocoonTierDefine`, Wind's
 *   `ResolveDefines`, the Cocoon build/hosting/transport/variant defines,
 *   `__LAND_COCOON_ROUTE__`, `__LAND_COCOON_POLICY__` and `NODE_ENV`).
 * - Writes `<DefineFile>` as `KEY=VALUE` lines (one per define) and
 *   `<TargetFile>` as shell assignments `ENTRY='...'` and `OUTFILE='...'`.
 *   Both paths are serialized with POSIX `/` separators on every platform, so
 *   the sourced plan is identical on Windows and POSIX hosts.
 * - Refuses a missing argument or an invalid `CocoonTierDefine` JSON blob
 *   (mechanism: thrown `Error`, non-zero exit; error codes
 *   `BundlePlan:CocoonTierDefine:InvalidJSON` and `...:NotObject`).
 *
 * ## Limits
 *
 * - Writes the two plan files only; `Rest Bundle` does the bundling.
 * - Reads `process.argv` and the process environment; it does not set defines
 *   for its own process.
 */

import { writeFileSync } from "node:fs";
import { posix, relative } from "node:path";

import {
	ReadEnvironment,
	ReadEnvironmentText,
} from "@codeeditorland/common/Generated/EnvironmentRegistry/Reader.js";
import { DecodeBoundaryJSON } from "@codeeditorland/common/Target/Function/Boundary.js";
import { ResolveDefines } from "@codeeditorland/wind/Configuration/Defines.js";

import PolicyOf from "./Route/Function/PolicyOf.js";
import RouteFromEnv from "./Route/Function/RouteFromEnv.js";
import BuildMode from "./Variants/Function/BuildMode.js";
import BundleTarget from "./Variants/Function/BundleTarget.js";
import ContentVariant from "./Variants/Function/ContentVariant.js";
import HostingFor from "./Variants/Function/HostingFor.js";
import TransportFor from "./Variants/Function/TransportFor.js";

const [Variant, DefineFile, TargetFile, On] = process.argv.slice(2);

if (!Variant || !DefineFile || !TargetFile) {
	throw new Error(
		"usage: node Configuration/BundlePlan.js <Variant> <DefineFile> <TargetFile> <On>",
	);
}

const env = { ...ReadEnvironment(), LAND_COCOON_VARIANT: Variant };

const TierDefines = (() => {
	const Raw = ReadEnvironmentText("CocoonTierDefine");

	if (!Raw || Raw.trim().length === 0) return {};

	let Parsed: unknown;

	const Decoded = DecodeBoundaryJSON(Raw);

	if (!Decoded.Accept) {
		throw new Error(
			`BundlePlan:CocoonTierDefine:InvalidJSON:${Decoded.Diagnostic.Body.Message}`,
		);
	}

	Parsed = Decoded.Value;

	if (
		typeof Parsed !== "object" ||
		Parsed === null ||
		Array.isArray(Parsed)
	) {
		throw new Error("BundlePlan:CocoonTierDefine:NotObject");
	}

	return Parsed as Record<string, string>;
})();

const Target = BundleTarget(env);

const Route = RouteFromEnv(env);

writeFileSync(
	DefineFile,

	Object.entries({
		...ResolveDefines(env),

		...TierDefines,

		__LAND_COCOON_BUILD__: JSON.stringify(BuildMode(env)),

		__LAND_COCOON_HOSTING__: JSON.stringify(
			HostingFor(undefined, env).Name,
		),

		__LAND_COCOON_TRANSPORT__: JSON.stringify(
			TransportFor(undefined, env).Name,
		),

		__LAND_COCOON_VARIANT__: JSON.stringify(ContentVariant(env)),

		__LAND_COCOON_ROUTE__: JSON.stringify(Route),

		__LAND_COCOON_POLICY__: JSON.stringify(PolicyOf(Route)),

		"process.env.NODE_ENV": JSON.stringify(
			ReadEnvironmentText("NODE_ENV") ||
				(On === "true" ? "development" : "production"),
		),
	} satisfies Record<string, string>)
		.map(([Key, Value]) => `${Key}=${Value}`)
		.join("\n") + "\n",
);

// `OUTFILE` is sourced by `Source/prepublishOnly.sh` and passed to `Rest
// Bundle --Out`. Keep it slash-normalized: `path.join` would emit
// `Target\Bootstrap\...` on Windows and make the generated plan OS-dependent.
const OutFile = posix.join(
	Target.Outdir,

	relative(Target.Outbase, Target.Entry)
		.replaceAll("\\", "/")
		.replace(/\.ts$/, ".js"),
);

const Quote = (Value: string) => `'${Value.replaceAll("'", "'\\''")}'`;

writeFileSync(
	TargetFile,

	`ENTRY=${Quote(Target.Entry)}\nOUTFILE=${Quote(OutFile)}\n`,
);
