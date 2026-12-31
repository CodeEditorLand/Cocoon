/**
 * # Cocoon/Source/Protocol/Reply/Function/ShouldSuppressCocoonReply.ts: suppresses Cocoon's duplicate reply after the renderer reply was forwarded.
 *
 * @module Protocol/Reply/Function/ShouldSuppressCocoonReply
 */

import ReplyState from "../Value/ReplyState.js";

import ReadExtHostFrameHeader from "./ReadExtHostFrameHeader.js";

/** True once for a reply frame whose request ID was settled by a forwarded renderer reply. */
export default (Value: unknown): boolean => {
	const Header = ReadExtHostFrameHeader(Value);

	if (!Header || Header.Body.Type < 7 || Header.Body.Type > 12) return false;

	return ReplyState.Forwarded.delete(Header.Body.RequestID);
};
