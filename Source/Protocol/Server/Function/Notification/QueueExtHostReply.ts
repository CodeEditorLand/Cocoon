/**
 * # Cocoon/Source/Protocol/Server/Function/Notification/QueueExtHostReply.ts: queues one ext-host frame for relay to Mountain.
 *
 * @module Protocol/Server/Function/Notification/QueueExtHostReply
 *
 * ## Contract
 *
 * - `QueueExtHostReply(Bytes)`: appends one serialized ext-host frame to the ordered `State.ReplyQueue` relay to Mountain as `extensionHostMessage`.
 * - Drops the one-byte Ready/Initialized/Terminate handshake control frames: they belong to Cocoon's own handshake with the vanilla extension host and must not reach the renderer, whose `AcquireExtensionHostPort` drives a separate Ready/Initialized handshake and whose RPCProtocol would otherwise parse them as truncated RPC messages.
 * - Applies the shared ownership policy (`LookupMainThreadOwnership`): raw frames for `StockRenderer` methods (all 35 language-feature registrations plus `$unregister`, diagnostics `$changeMany`/`$clear`, decoration `$registerDecorationProvider`/`$unregisterDecorationProvider`/`$onDidChange`) still relay to the stock renderer, and Cocoon Relay skips Mountain forwarding for them. `Mountain`-owned frames are withheld; `Split` and unclassified frames keep relaying alongside Mountain forwarding.
 * - Relay failures are logged once per distinct message and never break the local ext-host path.
 */

import ExtensionHostMessageMethod from "../../Value/ExtensionHostMessageMethod.js";

import State from "../../Value/State.js";

import ShouldRelayExtHostFrame from "../../../Ownership/ExtHostFrameOwnership.js";

import ValidateExtHostFrame from "../../../Validation/ValidateExtHostFrame.js";

import { QuarantineExtHostFrame } from "../../../Validation/QuarantineExtHostFrame.js";

import RelayNotificationToMountain from "./RelayNotificationToMountain.js";

/** Queues one ext-host frame for relay to Mountain as `extensionHostMessage`. */
export default (Bytes: Uint8Array): void => {
	// The vanilla ext host's handshake frames (Ready [2], Initialized [1],
	// Terminate [3]) are addressed to Cocoon's RunPort, not to the renderer.
	// The renderer's handshake is driven by Wind's AcquireExtensionHostPort;
	// relaying a one-byte control frame there would either resolve that
	// handshake a second time or make its RPCProtocol treat the byte as a
	// truncated RPC message. Real RPC frames are always at least 5 bytes.
	if (
		Bytes.byteLength === 1 &&
		(Bytes[0] === 1 || Bytes[0] === 2 || Bytes[0] === 3)
	) {
		return;
	}

	// Malformed frames are quarantined, never relayed into the renderer's
	// RPCProtocol event loop. Keep only a bounded preview/fingerprint.
	const Validation = ValidateExtHostFrame(Bytes);

	if (!Validation.Accept) {
		const Record = QuarantineExtHostFrame(Bytes, Validation.Diagnostics);

		console.error(
			"[cocoon] quarantined malformed ext-host frame:",
			JSON.stringify({
				Fingerprint: Record.Fingerprint,
				ByteLength: Record.ByteLength,
				Diagnostics: Record.Diagnostics,
			}),
		);

		return;
	}

	// Ownership policy: StockRenderer frames relay raw; Mountain-owned frames
	// are withheld; Split/unclassified frames keep relaying alongside Mountain.
	if (!ShouldRelayExtHostFrame(Bytes)) return;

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
