/**
 * # Cocoon/Source/Protocol/InitData/Function/Uri/ResolveUriScheme.ts: resolves the product URI scheme.
 *
 * @module Protocol/InitData/Function/Uri/ResolveUriScheme
 */

import NormalizeUriScheme from "./NormalizeUriScheme.js";

/** Resolves the product URI scheme; mirrors Mountain's `ResolveUriScheme`. */
export default (Product?: any): string => {
	const FromEnv = process.env["ProductUrlProtocol"];

	const Candidate =
		typeof FromEnv === "string" && FromEnv.trim().length > 0
			? FromEnv
			: Product?.urlProtocol;

	return NormalizeUriScheme(Candidate, "fiddee");
};
