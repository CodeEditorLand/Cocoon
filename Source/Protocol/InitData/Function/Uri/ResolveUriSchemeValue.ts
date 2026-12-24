/**
 * # Cocoon/Source/Protocol/InitData/Function/Uri/ResolveUriSchemeValue.ts: resolves one `appUriScheme` value, falling back to the product scheme.
 *
 * @module Protocol/InitData/Function/Uri/ResolveUriSchemeValue
 */

import NormalizeUriScheme from "./NormalizeUriScheme.js";

import ResolveUriScheme from "./ResolveUriScheme.js";

/** Resolves one `appUriScheme` value, falling back to the product scheme. */
export default (Value: unknown, Product?: any): string => {
	if (typeof Value === "string" && Value.trim().length > 0) {
		return NormalizeUriScheme(Value, ResolveUriScheme(Product));
	}

	return ResolveUriScheme(Product);
};
