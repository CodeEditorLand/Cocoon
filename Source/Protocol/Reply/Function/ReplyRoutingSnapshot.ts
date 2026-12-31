/**
 * # Cocoon/Source/Protocol/Reply/Function/ReplyRoutingSnapshot.ts: plain inspection view of reply-routing state.
 *
 * @module Protocol/Reply/Function/ReplyRoutingSnapshot
 */

import ReplyState from "../Value/ReplyState.js";

import { SnapshotSurfaceMeasurements } from "../../Ownership/SurfaceDescriptorOwnership.js";

/** Plain JSON-safe view for tests and the debug health snapshot. */
export default (): Record<string, unknown> => ({
	Forwarded: [...ReplyState.Forwarded],

	Generation: ReplyState.Generation,

	Owned: ReplyState.Owned.size,

	Ownership: { ...ReplyState.Ownership },

	Pending: [...ReplyState.Pending.values()].map((Pending) => ({
		Generation: Pending.Generation,

		Method: Pending.Method,

		RequestID: Pending.RequestID,

		Surface: Pending.Surface,
	})),

	RendererRelayAvailable: ReplyState.RendererRelayAvailable,

	Shapes: ReplyState.ShapeByRPCID.size,

	SurfaceMeasurements: SnapshotSurfaceMeasurements(),

	TimeoutMs: ReplyState.TimeoutMs,
});
