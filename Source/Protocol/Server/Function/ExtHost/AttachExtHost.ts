/**
 * # Cocoon/Source/Protocol/Server/Function/ExtHost/AttachExtHost.ts: registers the ext-host sink and starts forwarding its frames.
 *
 * @module Protocol/Server/Function/ExtHost/AttachExtHost
 */

import type ExtHostSink from "../../Interface/ExtHostSink.js";

import State from "../../Value/State.js";

import QueueExtHostReply from "../Notification/QueueExtHostReply.js";

/** Registers the ext-host sink and starts forwarding its frames to Mountain. */
export default (Sink: ExtHostSink): void => {

	State.ExtHost = Sink;

	Sink.OnData((Bytes: Uint8Array) => {
		if (State.ExtHost !== Sink) return;

		QueueExtHostReply(Bytes);
	});
};
