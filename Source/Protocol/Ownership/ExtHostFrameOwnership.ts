/**
 * # Cocoon/Source/Protocol/Ownership/ExtHostFrameOwnership.ts: raw ext-host frame relay filter driven by the generated ownership policy.
 *
 * @module Protocol/Ownership/ExtHostFrameOwnership
 *
 * ## Contract
 *
 * - `ShouldRelayExtHostFrame(Bytes) -> boolean`: validates one raw ext-host
 *   RPCProtocol frame with the shared `ValidateExtHostFrame`, then for a valid
 *   `Request` frame looks up `LookupMainThreadOwnership(undefined, Method)` and
 *   returns `ShouldRelayToRenderer(Decision)`:
 *   - `StockRenderer`: returns true (the raw frame reaches the stock renderer).
 *   - `Mountain`: returns false (the raw frame is withheld; Cocoon Relay/Mountain
 *     owns the call).
 *   - `Split`: returns true (raw relay continues alongside Mountain forwarding).
 * - Invalid frames, replies, handshake bytes and non-request frames return true
 *   and relay unchanged here; `QueueExtHostReply` quarantines invalid frames
 *   before calling this filter.
 * - Tracks numeric handles of withheld Mountain-owned registrations so their
 *   generic `$unregister(handle)` is withheld too, even though `$unregister`
 *   itself is StockRenderer for stock-owned registrations.
 * - `ResetSuppressedExtHostHandles()`: clears the tracked handles; called by
 *   `AttachExtHost` and `DetachExtHost` when the ext-host session changes.
 *
 * ## Limits
 *
 * - Decoding/validation (JSON and mixed arguments, UTF-8, bounds, depth and
 *   prototype-pollution checks) is owned by `Validation/ValidateExtHostFrame`;
 *   this module keeps no local frame parser.
 * - Method-only lookup is unambiguous for generated rows with a single owner;
 *   mixed-owner method names and unclassified methods default to Split.
 */

import ValidateExtHostFrame from "../Validation/ValidateExtHostFrame.js";

import {
	LookupMainThreadOwnership,
	ShouldRelayToRenderer,
} from "./MainThreadOwnership.js";

const SuppressedMountainHandles = new Set<number>();

/** Clears handles of Mountain-owned registrations suppressed on the previous connection. */
export const ResetSuppressedExtHostHandles = (): void => {
	SuppressedMountainHandles.clear();
};

const HandleOf = (Arguments: readonly unknown[]): number | undefined => {
	const Handle = Arguments[0];

	return typeof Handle === "number" && Number.isFinite(Handle) && Handle > 0
		? Handle
		: undefined;
};

const Bare = (Method: string): string =>
	Method.startsWith("$") ? Method.slice(1) : Method;

/** Whether one raw ext-host frame must be relayed to the stock renderer. */
export default (Bytes: Uint8Array): boolean => {
	const Result = ValidateExtHostFrame(Bytes);

	if (!Result.Accept || Result.Frame.Kind !== "Request") return true;

	const Request = Result.Frame;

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
