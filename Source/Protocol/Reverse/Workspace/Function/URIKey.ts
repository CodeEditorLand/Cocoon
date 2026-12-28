/**
 * # Cocoon/Source/Protocol/Reverse/Workspace/Function/URIKey.ts: URIKey.
 *
 * @module Protocol/Reverse/Workspace/Function/URIKey
 */

import NormalizeURIKey from "@codeeditorland/common/Target/Function/NormalizeURIKey.js";

/** Stable comparison key for a URI component record or string (shared codec). */

export default (Value: any): string => NormalizeURIKey(Value) ?? String(Value);
