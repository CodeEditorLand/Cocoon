/**
 * # Cocoon/Source/Protocol/InitData/Function/URI/NormalizeURIScheme.ts: normalizes one URI scheme, falling back when invalid.
 *
 * @module Protocol/InitData/Function/URI/NormalizeURIScheme
 */

import { ProductURLProtocol } from "@codeeditorland/common/Generated/ProductIdentity/Constants.js";

import { IsURISchemeSyntax } from "@codeeditorland/common/Generated/URISchemeRegistry/Constants.js";

/** Normalizes one URI scheme, falling back to `Fallback` when invalid. */
export default (
	Value: unknown,

	Fallback: string = ProductURLProtocol,
): string => {

	const Candidate =
		typeof Value === "string" ? Value.trim().toLowerCase() : "";

	return IsURISchemeSyntax(Candidate) ? Candidate : Fallback;
};
