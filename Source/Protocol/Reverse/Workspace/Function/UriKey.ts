/**
 * # Cocoon/Source/Protocol/Reverse/Workspace/Function/UriKey.ts: UriKey.
 *
 * @module Protocol/Reverse/Workspace/Function/UriKey
 */

import { NormalizeUri } from "../../../InitData.js";

/** Stable comparison key for a URI component record or string. */

export default (Value: any): string => {
	const Uri = NormalizeUri(Value);

	if (!Uri || typeof Uri !== "object") return String(Uri);

	return `${Uri.scheme ?? ""}://${Uri.authority ?? ""}${Uri.path ?? ""}`;
};
