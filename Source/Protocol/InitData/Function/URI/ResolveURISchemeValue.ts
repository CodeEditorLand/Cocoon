/**
 * # Cocoon/Source/Protocol/InitData/Function/URI/ResolveURISchemeValue.ts: resolves one `appUriScheme` value, falling back to the product scheme.
 *
 * @module Protocol/InitData/Function/URI/ResolveURISchemeValue
 */

import NormalizeURIScheme from "./NormalizeURIScheme.js";

import ResolveURIScheme from "./ResolveURIScheme.js";

/** Resolves one `appUriScheme` value, falling back to the product scheme. */
export default (Value: unknown, Product?: any): string => {

	if (typeof Value === "string" && Value.trim().length > 0) {
		return NormalizeURIScheme(Value, ResolveURIScheme(Product));
	}

	return ResolveURIScheme(Product);
};
