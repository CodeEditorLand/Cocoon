/**
 * # Cocoon/Source/Protocol/Reply/Function/ResolveReplyRoute.ts: resolves one typed reply-routing decision from the generated contract.
 *
 * @module Protocol/Reply/Function/ResolveReplyRoute
 *
 * ## Contract
 *
 * - Reads the explicit generated contract fields through
 *   `LookupMainThreadOwnership`: `RawRelay`, `MountainForward`, `StockReply`,
 *   `MountainReply`, `RequiresReplyRouting`, `Owner`, `Reason`, `Shape` and
 *   `Method`.
 * - No runtime fallback reconstructs ownership from `Owner`/`ReturnVoid`, and
 *   no per-surface deferral override exists. A generated row without the
 *   explicit contract fields is refused by `LookupMainThreadOwnership` instead
 *   of defaulted.
 * - `Deferred` is true exactly when the generated `StockReply` is
 *   `"AwaitRenderer"`.
 */

import {
	LookupMainThreadOwnership,
	type MainThreadOwnershipDecision,
} from "../../Ownership/MainThreadOwnership.js";

import type { ReplyRoute } from "../Interface/ReplyRoute.js";

const WireOf = (Method: string): string =>
	Method.startsWith("$") ? Method : `$${Method}`;

/** Resolves the typed reply route for one MainThread method. */
export default (Surface: string | undefined, Method: string): ReplyRoute => {

	const Decision: MainThreadOwnershipDecision = LookupMainThreadOwnership(
		Surface,

		Method,
	);

	return {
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
	};
};
