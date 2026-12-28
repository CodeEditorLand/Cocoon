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
 *   (`ResolveReplyRoute`), and returns `Route.RawRelay`:
 *   - `StockRenderer`: returns true (the raw frame reaches the stock renderer).
 *   - `Mountain`: returns false (the raw frame is withheld; Cocoon Relay/Mountain
 *     owns the call).
 *   - legacy `Split`: returns true only for an explicit generated
 *     `SideEffect=NonOverlapping` contract; the generated contract forbids any
 *     other `RawRelay && MountainForward` row.
 * - Invalid frames, replies, handshake bytes and non-request frames return true
 *   and relay unchanged here; `QueueExtHostReply` quarantines invalid frames
 *   before calling this filter.
 * - Tracks numeric handles of withheld registration rows (generated
 *   `Register=true`, not a method-name guess) keyed per shape so the matching
 *   `$unregister` or `$unregister*` call is withheld too even when that
 *   unregister row itself is `StockRenderer`. A shape-less registration is
 *   tracked under the wildcard shape and consumed by either a shape-aware or a
 *   shape-less unregister; a suppressed handle is consumed once.
 * - `ResetSuppressedExtHostHandles()`: clears the tracked handles; called by
 *   `AttachExtHost` and `DetachExtHost` when the ext-host session changes.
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

import ValidateExtHostFrame from "../Validation/ValidateExtHostFrame.js";

import ResolveReplyRoute from "../Reply/Function/ResolveReplyRoute.js";

import ShapeOfExtHostRPCID from "../Reply/Function/ShapeOfExtHostRPCID.js";

import type { ReplyRoute } from "../Reply/Interface/ReplyRoute.js";

const SuppressedHandles = new Map<string, Set<number>>();

const AnyShape = "*";

/** Clears handles of withheld registrations suppressed on the previous connection. */
export const ResetSuppressedExtHostHandles = (): void => {

	SuppressedHandles.clear();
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

	let Handles = SuppressedHandles.get(Key);

	if (!Handles) {
		Handles = new Set<number>();

		SuppressedHandles.set(Key, Handles);
	}

	Handles.add(Handle);
};

const TakeSuppressed = (
	Shape: string | undefined,

	Handle: number,
): boolean => {

	const Keys =
		Shape === undefined
			? [...SuppressedHandles.keys()]
			: [ShapeKey(Shape), AnyShape];

	for (const Key of Keys) {
		const Handles = SuppressedHandles.get(Key);

		if (Handles?.delete(Handle) === true) {
			if (Handles.size === 0) SuppressedHandles.delete(Key);

			return true;
		}
	}

	return false;
};

/** Every generated unregistration wire name (`unregister`, `unregisterX`). */
const IsUnregisterMethod = (Name: string): boolean =>
	Name.toLowerCase().startsWith("unregister");

/** Whether one raw ext-host frame must be relayed to the stock renderer. */
export default (Bytes: Uint8Array): boolean => {

	const Result = ValidateExtHostFrame(Bytes);

	if (!Result.Accept || Result.Frame.Kind !== "Request") return true;

	const Request = Result.Frame;

	const Name = Bare(Request.Method);

	const Shape = ShapeOfExtHostRPCID(Request.RPCID);

	const Surface = Shape === undefined ? undefined : `ExtHostRPC/${Shape}`;

	const Route: ReplyRoute = ResolveReplyRoute(Surface, Request.Method);

	if (!Route.RawRelay) {
		const Handle = HandleOf(Request.Arguments);

		if (Handle !== undefined) {
			if (Route.Register) Suppress(Shape, Handle);

			else if (IsUnregisterMethod(Name)) TakeSuppressed(Shape, Handle);
		}

		return false;
	}

	if (IsUnregisterMethod(Name)) {
		const Handle = HandleOf(Request.Arguments);

		if (Handle !== undefined && TakeSuppressed(Shape, Handle)) {
			return false;
		}
	}

	return true;
};
