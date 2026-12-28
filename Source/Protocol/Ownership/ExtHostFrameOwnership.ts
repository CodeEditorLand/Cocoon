/**
 * # Cocoon/Source/Protocol/Ownership/ExtHostFrameOwnership.ts: raw ext-host frame relay filter driven by the ownership policy.
 *
 * @module Protocol/Ownership/ExtHostFrameOwnership
 *
 * ## Contract
 *
 * - `ShouldRelayExtHostFrame(Bytes) -> boolean`: parses one ext-host RPCProtocol
 *   request frame, looks up `LookupMainThreadOwnership(undefined, Method)`, and
 *   returns `ShouldRelayToRenderer(Decision)`:
 *   - `StockRenderer`: returns true (the raw frame reaches the stock renderer).
 *   - `Mountain`: returns false (the raw frame is withheld; Cocoon Relay/Mountain
 *     owns the call).
 *   - `Split`: returns true (raw relay continues alongside Mountain forwarding).
 * - Reply frames, mixed-arg frames (types 3-4), handshake bytes and malformed
 *   frames return true and relay unchanged.
 * - Tracks numeric handles of withheld Mountain-owned registrations so their
 *   generic `$unregister(handle)` is withheld too, even though `$unregister`
 *   itself is StockRenderer for stock-owned registrations.
 * - `ResetSuppressedExtHostHandles()`: clears the tracked handles; called by
 *   `AttachExtHost` and `DetachExtHost` when the ext-host session changes.
 *
 * ## Limits
 *
 * - Parses only simple-JSON request frames (types 1-2):
 *   type(1) + req(4) + rpcId(1) + methodLength(1) + method bytes +
 *   argsLength(4 BE) + args JSON string.
 * - Method-only lookup is unambiguous for the StockRenderer and Mountain
 *   methods in the first batch; unclassified methods default to Split and keep
 *   relaying.
 */

import {
	LookupMainThreadOwnership,
	ShouldRelayToRenderer,
} from "./MainThreadOwnership.js";

const Decoder = new TextDecoder();

const SuppressedMountainHandles = new Set<number>();

/** Clears handles of Mountain-owned registrations suppressed on the previous connection. */
export const ResetSuppressedExtHostHandles = (): void => {
	SuppressedMountainHandles.clear();
};

interface RequestFrame {
	Method: string;

	Arguments: unknown[];
}

/** Parses a simple-JSON RPCProtocol request frame; undefined for anything else. */
const ParseRequest = (Bytes: Uint8Array): RequestFrame | undefined => {
	const Type = Bytes[0] ?? 0;

	if (Type !== 1 && Type !== 2) return undefined;

	if (Bytes.length < 7) return undefined;

	const MethodLength = Bytes[6] ?? 0;

	const ArgsLengthOffset = 7 + MethodLength;

	if (MethodLength === 0 || Bytes.length < ArgsLengthOffset + 4) {
		return undefined;
	}

	const ArgsLength = new DataView(
		Bytes.buffer,

		Bytes.byteOffset,

		Bytes.byteLength,
	).getUint32(ArgsLengthOffset, false);

	const ArgsOffset = ArgsLengthOffset + 4;

	if (Bytes.length < ArgsOffset + ArgsLength) return undefined;

	let Arguments: unknown;

	try {
		Arguments = JSON.parse(
			Decoder.decode(Bytes.subarray(ArgsOffset, ArgsOffset + ArgsLength)),
		);
	} catch {
		return undefined;
	}

	if (!Array.isArray(Arguments)) return undefined;

	return {
		Method: Decoder.decode(Bytes.subarray(7, ArgsLengthOffset)),

		Arguments,
	};
};

const HandleOf = (Arguments: unknown[]): number | undefined => {
	const Handle = Arguments[0];

	return typeof Handle === "number" && Number.isFinite(Handle) && Handle > 0
		? Handle
		: undefined;
};

const Bare = (Method: string): string =>
	Method.startsWith("$") ? Method.slice(1) : Method;

/** Whether one raw ext-host frame must be relayed to the stock renderer. */
export default (Bytes: Uint8Array): boolean => {
	const Request = ParseRequest(Bytes);

	if (!Request) return true;

	const Name = Bare(Request.Method);

	const Decision = LookupMainThreadOwnership(undefined, Request.Method);

	if (!ShouldRelayToRenderer(Decision)) {
		if (Name.startsWith("register")) {
			const Handle = HandleOf(Request.Arguments);

			if (Handle !== undefined) SuppressedMountainHandles.add(Handle);
		}

		return false;
	}

	if (Name === "unregister") {
		const Handle = HandleOf(Request.Arguments);

		if (Handle !== undefined && SuppressedMountainHandles.delete(Handle)) {
			return false;
		}
	}

	return true;
};
