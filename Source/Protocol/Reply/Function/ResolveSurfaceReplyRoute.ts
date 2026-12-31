/**
 * # Cocoon/Source/Protocol/Reply/Function/ResolveSurfaceReplyRoute.ts: resolves one typed reply route from the generated SurfaceDescriptor ownership projection.
 *
 * @module Protocol/Reply/Function/ResolveSurfaceReplyRoute
 */

import {
	LookupMainThreadOwnership,
	type MainThreadOwnershipDecision,
} from "../../Ownership/SurfaceDescriptorOwnership.js";

import {
	CreateReplyRoute,
	type ReplyRoute,
} from "../Interface/ReplyRoute.js";

const WireOf = (Method: string): string =>
	Method.startsWith("$") ? Method : `$${Method}`;

/** Resolves the typed reply route for one MainThread method from descriptor rows. */
export default (Surface: string | undefined, Method: string): ReplyRoute => {
	const Decision: MainThreadOwnershipDecision = LookupMainThreadOwnership(
		Surface,

		Method,
	);

	return CreateReplyRoute({
		Deferred: Decision.StockReply === "AwaitRenderer",

		MountainForward: Decision.MountainForward,

		MountainReply: Decision.MountainReply,

		Method: Decision.Method ?? WireOf(Method),

		Owner: Decision.Owner,

		RawRelay: Decision.RawRelay,

		Reason: Decision.Reason,

		Register: Decision.Register,

		...(Decision.Shape === undefined ? {} : { Shape: Decision.Shape }),

		StockReply: Decision.StockReply,
	});
};
