/**
 * # Cocoon/Source/Protocol/Server/Function/Notification/QueueExtHostReply.ts: queues one ext-host frame for relay to Mountain.
 *
 * @module Protocol/Server/Function/Notification/QueueExtHostReply
 */

import ExtensionHostMessageMethod from "../../Value/ExtensionHostMessageMethod.js";

import State from "../../Value/State.js";

import RelayNotificationToMountain from "./RelayNotificationToMountain.js";

/** Queues one ext-host frame for relay to Mountain as `extensionHostMessage`. */
export default (Bytes: Uint8Array): void => {

	const Parameter = Buffer.from(
		JSON.stringify({ data: Array.from(Bytes) }),

		"utf8",
	);

	State.ReplyQueue = State.ReplyQueue.then(() =>
		RelayNotificationToMountain(ExtensionHostMessageMethod, Parameter),
	).catch((Failure: unknown) => {
		const Message =
			Failure instanceof Error ? Failure.message : String(Failure);

		if (Message !== State.LastReplyError) {
			State.LastReplyError = Message;

			console.error("[cocoon] ext-host reply relay failed:", Message);
		}
	});
};
