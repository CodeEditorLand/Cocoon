/**
 * # Cocoon/Source/Protocol/Server/Function/Notification/QueueExtHostReply.ts: queues one ext-host frame for relay to Mountain.
 *
 * @module Protocol/Server/Function/Notification/QueueExtHostReply
 *
 * ## Contract
 *
 * - `QueueExtHostReply(Bytes)`: appends one serialized ext-host frame to the ordered `State.ReplyQueue` relay to Mountain as `extensionHostMessage`.
 * - Drops the one-byte Ready/Initialized/Terminate handshake control frames: they belong to Cocoon's own handshake with the vanilla extension host and must not reach the renderer, whose `AcquireExtensionHostPort` drives a separate Ready/Initialized handshake and whose RPCProtocol would otherwise parse them as truncated RPC messages.
 * - Drops ext-host `$registerDocumentSymbolProvider` request frames whose selector is CSS-only (`css`/`scss`/`less`) and the `$unregister(handle)` / `$unregisterDocumentSymbolProvider(handle)` frames for those tracked handles: Cocoon's own RPCProtocol already registers them with Mountain for Sky's wildcard renderer provider, and relaying the registration would make the stock `MainThreadLanguageFeatures` register a second Monaco provider and duplicate every CSS outline symbol. JS/TS/JSON registrations, other `$register*Provider` frames, and `$unregister(handle)` for handles this filter did not suppress still relay.
 * - Relay failures are logged once per distinct message and never break the local ext-host path.
 */

import ExtensionHostMessageMethod from "../../Value/ExtensionHostMessageMethod.js";

import State from "../../Value/State.js";

import IsDuplicateDocumentSymbolRegistration from "./IsDuplicateDocumentSymbolRegistration.js";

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

	// CSS-only document-symbol providers are served by Sky's wildcard renderer
	// provider; relaying their registration would add a duplicate stock Monaco
	// provider (quick outline showed each CSS symbol twice). Other languages
	// keep the stock renderer provider, so only CSS-only registrations and
	// unregisters for the handles this filter suppressed are withheld.
	if (IsDuplicateDocumentSymbolRegistration(Bytes)) return;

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
