/**
 * # Cocoon/Source/Configuration/Variants/Function/BundleTarget.ts: bootstrap entry and output paths.
 *
 * @module Configuration/Variants/Function/BundleTarget
 *
 * ## Contract
 *
 * - `Fn(Env = ReadEnvironment()) -> { Entry, Outbase, Outdir }`: the bundle
 *   entry and output paths for the selected content variant (`Main`, `Child`,
 *   `Bridge`, `Hooks`) resolved through `ContentVariant(Env)`.
 *
 * ## Limits
 *
 * - Maps paths only; it does not write files or validate that the entry
 *   exists.
 */

import { ReadEnvironment } from "@codeeditorland/common/Generated/EnvironmentRegistry/Reader.js";

import ContentVariant from "./ContentVariant.js";

/** Bootstrap entry and output paths for the selected content variant. */
export default (
	Env: NodeJS.ProcessEnv = ReadEnvironment(),
): {
	readonly Entry: string;

	readonly Outbase: string;

	readonly Outdir: string;
} => {
	const Content = ContentVariant(Env);

	if (Content === "Bridge") {
		return {
			Entry: "Source/Bridge/MainContext.ts",

			Outbase: "Source/Bridge",

			Outdir: "Target/Bridge",
		};
	}

	if (Content === "Hooks") {
		return {
			Entry: "Source/Hooks/Telemetry.ts",

			Outbase: "Source/Hooks",

			Outdir: "Target/Hooks",
		};
	}

	if (Content === "Child") {
		return {
			Entry: "Source/Bootstrap/Implementation/Cocoon/Child.ts",

			Outbase: "Source/Bootstrap/Implementation/Cocoon",

			Outdir: "Target/Bootstrap/Implementation/Cocoon/Child",
		};
	}

	return {
		Entry: "Source/Bootstrap/Implementation/Cocoon/Main.ts",

		Outbase: "Source/Bootstrap/Implementation/Cocoon",

		Outdir: "Target/Bootstrap/Implementation/Cocoon",
	};
};
