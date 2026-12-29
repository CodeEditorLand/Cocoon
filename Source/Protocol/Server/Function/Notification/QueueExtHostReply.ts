/**
 * # Cocoon/Source/Protocol/Server/Function/Notification/QueueExtHostReply.ts: queues one ext-host frame for relay to Mountain.
 *
 * @module Protocol/Server/Function/Notification/QueueExtHostReply
 *
 * ## Contract
 *
 * - `QueueExtHostReply(Bytes)`: appends one serialized ext-host frame to the ordered `State.ReplyQueue` relay to Mountain as `extensionHostMessage`.
 * - Drops the one-byte Ready/Initialized/Terminate handshake control frames: they belong to Cocoon's own handshake with the vanilla extension host and must not reach the renderer, whose `AcquireExtensionHostPort` drives a separate Ready/Initialized handshake and whose RPCProtocol would otherwise parse them as truncated RPC messages.
 * - Applies the explicit generated ownership route to the frame it already validated (`ShouldRelayValidatedExtHostFrame`), so each ext-host frame is validated and parsed once: raw frames whose generated `RawRelay=true` relay to the stock renderer; frames with `RawRelay=false` are withheld. `RawRelay` and `MountainForward` are mutually exclusive in the generated contract (an explicit `Owner=Split` + `SideEffect=NonOverlapping` row is the only allowed overlap); unclassified methods are explicit stock-only raw relay, never both paths.
 * - `EncodeExtHostMessagePayload(Bytes)` writes the `{ "data": number[] }` JSON payload bytes directly, byte-identical to `JSON.stringify({ data: Array.from(Bytes) })` without allocating the intermediate number array or JSON string.
 * - Relay failures are logged once per distinct message and never break the local ext-host path.
 */

import { ShouldRelayValidatedExtHostFrame } from "../../../Ownership/ExtHostFrameOwnership.js";

import { QuarantineExtHostFrame } from "../../../Validation/QuarantineExtHostFrame.js";

import ValidateExtHostFrame from "../../../Validation/ValidateExtHostFrame.js";

import ExtensionHostMessageMethod from "../../Value/ExtensionHostMessageMethod.js";

import State from "../../Value/State.js";

import RelayNotificationToMountain from "./RelayNotificationToMountain.js";

const PayloadPrefix = Buffer.from('{"data":[', "ascii");

const PayloadSuffix = Buffer.from("]}", "ascii");

/** Encodes the ext-host frame bytes as the `{ "data": number[] }` JSON payload. */
export const EncodeExtHostMessagePayload = (Bytes: Uint8Array): Buffer => {
	const Output = Buffer.allocUnsafe(
		PayloadPrefix.length + Bytes.length * 4 + PayloadSuffix.length,
	);

	let Offset = PayloadPrefix.copy(Output, 0);

	for (let Index = 0; Index < Bytes.length; Index += 1) {
		if (Index > 0) Output[Offset++] = 0x2c;

		const Value = Bytes[Index]!;

		if (Value >= 100) {
			Output[Offset++] = 0x30 + Math.floor(Value / 100);
		}

		if (Value >= 10) {
			Output[Offset++] = 0x30 + Math.floor((Value % 100) / 10);
		}

		Output[Offset++] = 0x30 + (Value % 10);
	}

	Offset += PayloadSuffix.copy(Output, Offset);

	return Output.subarray(0, Offset);
};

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
				ByteLength: Record.ByteLength,
				Diagnostics: Record.Diagnostics,
				Fingerprint: Record.Fingerprint,
			}),
		);

		return;
	}

	// Ownership-route policy: the explicit generated RawRelay field decides; no
	// local ownership table or fallback is consulted here. Reuse the frame
	// validation above instead of parsing the same frame a second time.
	if (!ShouldRelayValidatedExtHostFrame(Validation)) return;

	const Parameter = EncodeExtHostMessagePayload(Bytes);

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
