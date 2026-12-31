/**
 * # Cocoon/Source/Protocol/Server/Function/Notification/QueueExtHostReply.ts: queues one ext-host frame for relay to Mountain.
 *
 * @module Protocol/Server/Function/Notification/QueueExtHostReply
 *
 * ## Contract
 *
 * - `QueueExtHostReply(Bytes) -> boolean`: validates and routes one serialized
 *   ext-host frame onto the ordered relay to Mountain as `extensionHostMessage`.
 *   Returns `false` only when an SCM frame was refused under explicit
 *   backpressure (`Cocoon:SCMRelay:Backpressure:...`); handled, withheld,
 *   dropped and quarantined frames return `true`.
 * - Drops the one-byte Ready/Initialized/Terminate handshake control frames: they belong to Cocoon's own handshake with the vanilla extension host and must not reach the renderer, whose `AcquireExtensionHostPort` drives a separate Ready/Initialized handshake and whose RPCProtocol would otherwise parse them as truncated RPC messages.
 * - Applies the explicit generated ownership route to the frame it already validated (`ShouldRelayValidatedExtHostFrame`), so each ext-host frame is validated and parsed once: raw frames whose generated `RawRelay=true` relay to the stock renderer; frames with `RawRelay=false` are withheld. `RawRelay` and `MountainForward` are mutually exclusive in the generated contract (an explicit `Owner=Split` + `SideEffect=NonOverlapping` row is the only allowed overlap); unclassified methods are explicit stock-only raw relay, never both paths.
 * - Raw-relayed SCM requests (`$scm:*`) go through `CoalesceSCMFrame`: a burst
 *   of consecutive provider/group/resource-state updates for the same target
 *   folds into one bounded merged frame with reply fan-out; every other frame
 *   flushes the pending SCM batch first and then relays unchanged, preserving
 *   source order. Registration/unregistration rows are never folded.
 * - `EncodeExtHostMessagePayload(Bytes)` is re-exported from its own leaf; it
 *   writes the `{ "data": number[] }` JSON payload bytes directly,
 *   byte-identical to `JSON.stringify({ data: Array.from(Bytes) })` without
 *   allocating the intermediate number array or JSON string.
 * - Relay failures are logged once per distinct message and never break the local ext-host path.
 */

import { ShouldRelayValidatedExtHostFrame } from "../../../Ownership/ExtHostFrameOwnership.js";

import { QuarantineExtHostFrame } from "../../../Validation/QuarantineExtHostFrame.js";

import ValidateExtHostFrame from "../../../Validation/ValidateExtHostFrame.js";

import {
	EnqueueExtHostFrame,
	FlushSCMRelayBatch,
	IsSCMFrame,
	QueueSCMFrame,
} from "./CoalesceSCMFrame.js";

export { default as EncodeExtHostMessagePayload } from "./EncodeExtHostMessagePayload.js";

/** Queues one ext-host frame for relay to Mountain as `extensionHostMessage`. */
export default (Bytes: Uint8Array): boolean => {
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
		return true;
	}

	// Malformed frames are quarantined, never relayed into the renderer's
	// RPCProtocol event loop. Keep only a bounded preview/fingerprint.
	const Validation = ValidateExtHostFrame(Bytes);

	if (!Validation.Accept) {
		const Record = QuarantineExtHostFrame(Bytes, Validation.Diagnostics);

		console.error(
			"[cocoon] quarantined malformed ext-host frame:",

			JSON.stringify({
				ByteLength: Record.Body.ByteLength,
				Diagnostics: Record.Body.Diagnostics,
				Fingerprint: Record.Body.Fingerprint,
			}),
		);

		return true;
	}

	// Ownership-route policy: the explicit generated RawRelay field decides; no
	// local ownership table or fallback is consulted here. Reuse the frame
	// validation above instead of parsing the same frame a second time.
	if (!ShouldRelayValidatedExtHostFrame(Validation)) return true;

	const Frame = Validation.Frame;

	// Raw-relayed SCM updates are coalesced at this source before they enter
	// the Mountain/extensionHostMessage relay; the coalescer preserves source
	// order, settles folded reply correlations and bounds the pending batch.
	if (IsSCMFrame(Frame) && Frame.Body.Kind === "Request") {
		return QueueSCMFrame(Frame, Bytes);
	}

	FlushSCMRelayBatch();

	EnqueueExtHostFrame(Bytes);

	return true;
};
