/**
 * # Cocoon/Source/Configuration/Variants/Function/SelectVariant.ts: resolved content and build rows.
 *
 * @module Configuration/Variants/Function/SelectVariant
 *
 * ## Contract
 *
 * - `Fn(Env = ReadEnvironment()) -> { Content, Build }`: the `Variants` rows
 *   for `ContentVariant(Env)` and `BuildMode(Env)`.
 *
 * ## Limits
 *
 * - Returns table rows only; it does not resolve paths or read defines.
 */

import { ReadEnvironment } from "@codeeditorland/common/Generated/EnvironmentRegistry/Reader.js";

import type VariantRow from "../Interface/VariantRow.js";
import Variants from "../Value/Variants.js";
import BuildMode from "./BuildMode.js";
import ContentVariant from "./ContentVariant.js";

/** Resolved content and build rows for the environment. */
export default (
	Env: NodeJS.ProcessEnv = ReadEnvironment(),
): {
	readonly Content: VariantRow;

	readonly Build: VariantRow;
} => {
	return {
		Build: Variants[BuildMode(Env)],

		Content: Variants[ContentVariant(Env)],
	};
};
