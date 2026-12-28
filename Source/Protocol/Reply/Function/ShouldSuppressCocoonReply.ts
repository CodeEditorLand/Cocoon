/**
 * # Cocoon/Source/Protocol/Reply/Function/ShouldSuppressCocoonReply.ts: suppresses Cocoon's duplicate reply after the renderer reply was forwarded.
 *
 * @module Protocol/Reply/Function/ShouldSuppressCocoonReply
 */

import ReadExtHostFrameHeader from "./ReadExtHostFrameHeader.js";

import ReplyState from "../Value/ReplyState.js";

/** True once for a reply frame whose request ID was settled by a forwarded renderer reply. */
export default (Value: unknown): boolean => {

	const Header = ReadExtHostFrameHeader(Value);

	if (!Header || Header.Type < 7 || Header.Type > 12) return false;

	return ReplyState.Forwarded.delete(Header.RequestID);
};
