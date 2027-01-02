/**
 * # Cocoon/Test/MainThreadOwnership/Function/ResetTestState.ts: resets Server reply queue, reply-routing, renderer availability and suppressed handles before each test.
 *
 * @module Test/MainThreadOwnership/Function/ResetTestState
 */

import { ResetSuppressedExtHostHandles } from "../../../Source/Protocol/Ownership/ExtHostFrameOwnership.js";

import ResetReplyRouting from "../../../Source/Protocol/Reply/Function/ResetReplyRouting.js";

import SetRendererRelayAvailable from "../../../Source/Protocol/Reply/Function/SetRendererRelayAvailable.js";

import State from "../../../Source/Protocol/Server/Value/State.js";

/** Clear session state shared by the static test bodies before each test. */
export default (): void => {
	State.ReplyQueue = Promise.resolve();

	State.LastReplyError = "";

	ResetReplyRouting();

	SetRendererRelayAvailable(false);

	ResetSuppressedExtHostHandles();
};
