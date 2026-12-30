/**
 * # Cocoon/Source/Configuration/Variants/Function/ContentVariant.ts: resolved content variant.
 *
 * @module Variants/Function/ContentVariant
 */

import { ReadEnvironment } from "@codeeditorland/common/Generated/EnvironmentRegistry/Reader.js";

import PolicyOf from "../../Route/Function/PolicyOf.js";

import RouteFromEnv from "../../Route/Function/RouteFromEnv.js";

import type ContentVariantName from "../Type/ContentVariantName.js";

/** Resolved content variant for the build environment. */
export default (
	Env: NodeJS.ProcessEnv = ReadEnvironment(),
): ContentVariantName => {

	const Explicit = Env["LAND_COCOON_VARIANT"]?.trim();

	if (
		Explicit === "Main" ||
		Explicit === "Child" ||
		Explicit === "Bridge" ||
		Explicit === "Hooks"
	) {
		return Explicit;
	}

	if (Env["LAND_EXTHOST_CHILD"] === "1") return "Child";

	const Record = RouteFromEnv(Env);

	if (
		PolicyOf(Record).Transport === "Bridge" ||
		Record.Transport === "Bridge"
	) {
		return "Bridge";
	}

	return "Main";
};
