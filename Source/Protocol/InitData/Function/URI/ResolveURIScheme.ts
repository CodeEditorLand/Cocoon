/**
 * # Cocoon/Source/Protocol/InitData/Function/URI/ResolveURIScheme.ts: resolves the product URI scheme.
 *
 * @module Protocol/InitData/Function/URI/ResolveURIScheme
 */

import { ReadProductURLProtocol } from "@codeeditorland/common/Generated/EnvironmentRegistry/Cocoon.js";

import { ProductURLProtocol } from "@codeeditorland/common/Generated/ProductIdentity/Constants.js";

import NormalizeURIScheme from "./NormalizeURIScheme.js";

/** Resolves the product URI scheme; mirrors Mountain's `ResolveURIScheme`. */
export default (Product?: any): string => {

	const FromEnv = ReadProductURLProtocol();

	return NormalizeURIScheme(
		typeof FromEnv === "string" && FromEnv.trim().length > 0
			? FromEnv
			: Product?.urlProtocol,

		ProductURLProtocol,
	);
};
