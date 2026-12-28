/**
 * # Cocoon/Source/Protocol/Reply/Function/ShapeOfExtHostRPCID.ts: resolves a raw-frame rpcId to its shape name.
 *
 * @module Protocol/Reply/Function/ShapeOfExtHostRPCID
 */

import ReplyState from "../Value/ReplyState.js";

/** Returns the generated shape for one MainContext proxy identifier, when registered. */
export default (RPCID: number): string | undefined =>
	ReplyState.ShapeByRPCID.get(RPCID);
