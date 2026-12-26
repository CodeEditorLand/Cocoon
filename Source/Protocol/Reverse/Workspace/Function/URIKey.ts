/**
 * # Cocoon/Source/Protocol/Reverse/Workspace/Function/URIKey.ts: URIKey.
 *
 * @module Protocol/Reverse/Workspace/Function/URIKey
 */

import { NormalizeURI } from "../../../InitData.js";

/** Stable comparison key for a URI component record or string. */

export default (Value: any): string => {

	const Uri = NormalizeURI(Value);

	if (!Uri || typeof Uri !== "object") return String(Uri);

	return `${Uri.scheme ?? ""}://${Uri.authority ?? ""}${Uri.path ?? ""}`;
};
