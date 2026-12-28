/**
 * # Cocoon/Source/Protocol/InitData/Function/URI/ResolveURIScheme.ts: resolves the product URI scheme.
 *
 * @module Protocol/InitData/Function/URI/ResolveURIScheme
 */

import NormalizeURIScheme from "./NormalizeURIScheme.js";

import { ProductURLProtocol } from "@codeeditorland/common/Generated/ProductIdentity.js";

/** Resolves the product URI scheme; mirrors Mountain's `ResolveURIScheme`. */
export default (Product?: any): string => {
	const FromEnv = process.env["ProductURLProtocol"];

	return NormalizeURIScheme(
		typeof FromEnv === "string" && FromEnv.trim().length > 0
			? FromEnv
			: Product?.urlProtocol,

		ProductURLProtocol,
	);
};
