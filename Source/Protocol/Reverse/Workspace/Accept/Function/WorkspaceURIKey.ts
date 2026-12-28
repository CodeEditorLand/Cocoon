/**
 * # Cocoon/Source/Protocol/Reverse/Workspace/Accept/Function/WorkspaceURIKey.ts: WorkspaceURIKey.
 *
 * @module Protocol/Reverse/Workspace/Accept/Function/WorkspaceURIKey
 */

import NormalizeURIKey from "@codeeditorland/common/Target/Function/NormalizeURIKey.js";

/** Canonical URI key for workspace comparison (all URI components, shared codec). */

export default (Value: any): string => NormalizeURIKey(Value) ?? "";
