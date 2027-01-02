/**
 * # Cocoon/Source/Configuration/Variants/Function/Compiled.ts: build-time defines baked by the bundle plan.
 *
 * @module Configuration/Variants/Function/Compiled
 *
 * ## Contract
 *
 * - `Fn() -> { Variant, Build, Hosting, Transport, Baked }`: the
 *   `__LAND_COCOON_*` build-time defines baked by the bundle plan, falling
 *   back to `ContentVariant()`, `BuildMode()`, `HostingFor().Name` and
 *   `TransportFor().Name` when a define is not a string; `Baked` is `true`
 *   only when all four are baked.
 *
 * ## Limits
 *
 * - Reads compile-time define globals only; it does not read the environment
 *   for a baked value.
 * - Calls `HostingFor()`/`TransportFor()` without an explicit record or
 *   environment when a define is absent.
 */

import BuildMode from "./BuildMode.js";
import ContentVariant from "./ContentVariant.js";
import HostingFor from "./HostingFor.js";
import TransportFor from "./TransportFor.js";

declare const __LAND_COCOON_VARIANT__: string | undefined;

declare const __LAND_COCOON_BUILD__: string | undefined;

declare const __LAND_COCOON_HOSTING__: string | undefined;

declare const __LAND_COCOON_TRANSPORT__: string | undefined;

/** Build-time defines baked by the bundle plan. */
export default (): {
	readonly Variant: string;

	readonly Build: string;

	readonly Hosting: string;

	readonly Transport: string;

	readonly Baked: boolean;
} => {
	const Variant =
		typeof __LAND_COCOON_VARIANT__ === "string"
			? __LAND_COCOON_VARIANT__
			: undefined;

	const Build =
		typeof __LAND_COCOON_BUILD__ === "string"
			? __LAND_COCOON_BUILD__
			: undefined;

	const Hosting =
		typeof __LAND_COCOON_HOSTING__ === "string"
			? __LAND_COCOON_HOSTING__
			: undefined;

	const Transport =
		typeof __LAND_COCOON_TRANSPORT__ === "string"
			? __LAND_COCOON_TRANSPORT__
			: undefined;

	return {
		Baked:
			Variant !== undefined &&
			Build !== undefined &&
			Hosting !== undefined &&
			Transport !== undefined,

		Build: Build ?? BuildMode(),

		Hosting: Hosting ?? HostingFor().Name,

		Transport: Transport ?? TransportFor().Name,

		Variant: Variant ?? ContentVariant(),
	};
};
