/**
 * # Cocoon/Source/Protocol/Reverse/Workspace/Function/URIKey.ts: URIKey.
 *
 * @module Protocol/Reverse/Workspace/Function/URIKey
 */

import { NormalizeURI } from "../../../InitData.js";

/** Stable comparison key for a URI component record or string. */

export default (Value: any): string => {
	const URI = NormalizeURI(Value);

	if (!URI || typeof URI !== "object") return String(URI);

	return `${URI.scheme ?? ""}://${URI.authority ?? ""}${URI.path ?? ""}`;
};
