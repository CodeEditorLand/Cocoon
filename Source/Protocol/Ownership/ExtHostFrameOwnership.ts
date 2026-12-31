/**
 * # Cocoon/Source/Protocol/Ownership/ExtHostFrameOwnership.ts: raw ext-host frame relay filter driven by the generated ownership policy.
 *
 * @module Protocol/Ownership/ExtHostFrameOwnership
 *
 * ## Contract
 *
 * - `ShouldRelayExtHostFrame(Bytes) -> boolean`: validates one raw ext-host
 *   RPCProtocol frame with the shared `ValidateExtHostFrame`, resolves the
 *   shape from the frame's `rpcId` (falling back to method-only lookup when the
 *   shape map is not registered yet), resolves the typed reply route
 *   (`LookupMainThreadOwnership`), and returns its explicit `RawRelay` field:
 *   - `StockRenderer`: returns true (the raw frame reaches the stock renderer).
 *   - `Mountain`: returns false (the raw frame is withheld; Cocoon Relay/Mountain
 *     owns the call).
 *   - legacy `Split`: returns true only for an explicit generated
 *     `SideEffect=NonOverlapping` contract; the generated contract forbids any
 *     other `RawRelay && MountainForward` row.
 * - Invalid frames, replies, handshake bytes and non-request frames return true
 *   and relay unchanged here (the sole exception is a Cancel for a withheld
 *   request ID); `QueueExtHostReply` quarantines invalid frames before calling
 *   this filter.
 * - Tracks numeric handles of withheld registration rows (generated
 *   `Register=true`, not a method-name guess) keyed per shape in one
 *   `CreateSessionScope` session map so the matching
 *   `$unregister` or `$unregister*` call is withheld too even when that
 *   unregister row itself is `StockRenderer`. A shape-less registration is
 *   tracked under the wildcard shape and consumed by either a shape-aware or a
 *   shape-less unregister; a suppressed handle is consumed once.
 * - Withheld request IDs live in a `CreateSessionScope` session set for the
 *   same session. `ResetSuppressedExtHostHandles()`: clears both scopes; called
 *   by `AttachExtHost` and `DetachExtHost` when the ext-host session changes.
 * - `ShouldRelayValidatedExtHostFrame(Result) -> boolean`: the same decision
 *   over a frame the caller already validated with `ValidateExtHostFrame`, so
 *   the source handler validates and parses each frame once instead of twice.
 * - Every accepted request increments the ownership-routing counters in
 *   `ReplyState` (`RawRelayedFrames` or `WithheldFrames`) for session
 *   diagnostics.
 * - A withheld request ID is remembered for the session so a later ext-host
 *   `Cancel` frame for that request is withheld too: the stock renderer never
 *   received the request, so raw-forwarding its cancel would only be
 *   discarded. A Cancel for a raw-relayed request still forwards.
 *
 * ## Limits
 *
 * - Decoding/validation (JSON and mixed arguments, UTF-8, bounds, depth and
 *   prototype-pollution checks) is owned by `Validation/ValidateExtHostFrame`;
 *   this module keeps no local frame parser.
 * - Shape-aware lookup uses the `MainContext` rpcId -> shape map registered by
 *   `RegisterMainContext`; before registration (or for an unknown rpcId) the
 *   method-only generated lookup is used.
 */

import { CreateSessionScope } from "@codeeditorland/common/Target/Function/SessionScope.js";

import {
	LookupMainThreadOwnership,
	type MainThreadOwnershipDecision,
} from "./SurfaceDescriptorOwnership.js";

import ShapeOfExtHostRPCID from "../Reply/Function/ShapeOfExtHostRPCID.js";

import ReplyState from "../Reply/Value/ReplyState.js";

import ValidateExtHostFrame, {
	type ValidateExtHostFrameResult,
} from "../Validation/ValidateExtHostFrame.js";

const SuppressedHandles = CreateSessionScope<string, Set<number>>();

/** Request IDs withheld from the stock renderer in this session. */
const WithheldRequests = CreateSessionScope<number>();

const MaxWithheldRequests = 4096;

const AnyShape = "*";

/** Clears handles of withheld registrations suppressed on the previous connection. */
export const ResetSuppressedExtHostHandles = (): void => {
	SuppressedHandles.Clear();

	WithheldRequests.Clear();
};

const RememberWithheldRequest = (RequestID: number): void => {
	if (WithheldRequests.Contains(RequestID)) return;

	if (WithheldRequests.Size() >= MaxWithheldRequests) {
		const Oldest = WithheldRequests.Entries()[0]?.[0];

		if (Oldest !== undefined) WithheldRequests.Remove(Oldest);
	}

	WithheldRequests.Add(RequestID);
};

const HandleOf = (Arguments: readonly unknown[]): number | undefined => {
	const Handle = Arguments[0];

	return typeof Handle === "number" && Number.isFinite(Handle) && Handle > 0
		? Handle
		: undefined;
};

const Bare = (Method: string): string =>
	Method.startsWith("$") ? Method.slice(1) : Method;

const ShapeKey = (Shape: string | undefined): string => Shape ?? AnyShape;

const Suppress = (Shape: string | undefined, Handle: number): void => {
	const Key = ShapeKey(Shape);

	let Handles = SuppressedHandles.Get(Key);

	if (!Handles) {
		Handles = new Set<number>();

		SuppressedHandles.Insert(Key, Handles);
	}

	Handles.add(Handle);
};

const TakeSuppressed = (
	Shape: string | undefined,

	Handle: number,
): boolean => {
	const Keys =
		Shape === undefined
			? SuppressedHandles.Entries().map(([Key]) => Key)
			: [ShapeKey(Shape), AnyShape];

	for (const Key of Keys) {
		const Handles = SuppressedHandles.Get(Key);

		if (Handles?.delete(Handle) === true) {
			if (Handles.size === 0) SuppressedHandles.Remove(Key);

			return true;
		}
	}

	return false;
};

/** Every generated unregistration wire name (`unregister`, `unregisterX`). */
const IsUnregisterMethod = (Name: string): boolean =>
	Name.toLowerCase().startsWith("unregister");

/** Whether one already-validated raw ext-host frame must be relayed to the stock renderer. */
export const ShouldRelayValidatedExtHostFrame = (
	Result: ValidateExtHostFrameResult,
): boolean => {
	if (!Result.Accept) return true;

	if (Result.Frame.Body.Kind === "Cancel") {
		return !WithheldRequests.Remove(Result.Frame.Body.RequestID);
	}

	if (Result.Frame.Body.Kind !== "Request") return true;

	const Request = Result.Frame.Body;

	const Name = Bare(Request.Method);

	// A new request with a reused ID is no longer the earlier withheld one.
	WithheldRequests.Remove(Request.RequestID);

	const Shape = ShapeOfExtHostRPCID(Request.RPCID);

	const Decision: MainThreadOwnershipDecision = LookupMainThreadOwnership(
		Shape === undefined ? undefined : `ExtHostRPC/${Shape}`,

		Request.Method,
	);

	if (!Decision.RawRelay) {
		RememberWithheldRequest(Request.RequestID);

		const Handle = HandleOf(Request.Arguments);

		if (Handle !== undefined) {
			if (Decision.Register) Suppress(Shape, Handle);
			else if (IsUnregisterMethod(Name)) TakeSuppressed(Shape, Handle);
		}

		ReplyState.Ownership.WithheldFrames += 1;

		return false;
	}

	if (IsUnregisterMethod(Name)) {
		const Handle = HandleOf(Request.Arguments);

		if (Handle !== undefined && TakeSuppressed(Shape, Handle)) {
			ReplyState.Ownership.WithheldFrames += 1;

			return false;
		}
	}

	ReplyState.Ownership.RawRelayedFrames += 1;

	return true;
};

/** Whether one raw ext-host frame must be relayed to the stock renderer. */
export default (Bytes: Uint8Array): boolean =>
	ShouldRelayValidatedExtHostFrame(ValidateExtHostFrame(Bytes));
