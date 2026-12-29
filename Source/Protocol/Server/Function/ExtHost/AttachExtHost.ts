/**
 * # Cocoon/Source/Protocol/Server/Function/ExtHost/AttachExtHost.ts: registers the ext-host sink and starts forwarding its frames.
 *
 * @module Protocol/Server/Function/ExtHost/AttachExtHost
 */

import { ResetSuppressedExtHostHandles } from "../../../Ownership/ExtHostFrameOwnership.js";

import ResetReplyRouting from "../../../Reply/Function/ResetReplyRouting.js";

import SetRendererRelayAvailable from "../../../Reply/Function/SetRendererRelayAvailable.js";

import type ExtHostSink from "../../Interface/ExtHostSink.js";

import State from "../../Value/State.js";

import { ResetSCMRelayState } from "../../Value/SCMRelayState.js";

import QueueExtHostReply from "../Notification/QueueExtHostReply.js";

/**
 * Registers the ext-host sink and starts forwarding its frames to Mountain.
 * The sink is not ready for renderer RPC frames until the handshake reaches
 * RPC phase and `MarkExtHostReady` flushes the frames queued so far.
 */
export default (Sink: ExtHostSink): void => {
	State.ExtHost = Sink;

	State.ExtHostReady = false;

	ResetSuppressedExtHostHandles();

	ResetReplyRouting();

	ResetSCMRelayState();

	SetRendererRelayAvailable(true);

	Sink.OnData((Bytes: Uint8Array) => {
		if (State.ExtHost !== Sink) return;

		QueueExtHostReply(Bytes);
	});
};
