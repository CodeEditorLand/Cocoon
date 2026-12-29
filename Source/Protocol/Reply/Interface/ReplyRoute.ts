/**
 * # Cocoon/Source/Protocol/Reply/Interface/ReplyRoute.ts: typed reply-routing decision for one MainThread request.
 *
 * @module Protocol/Reply/Interface/ReplyRoute
 */

/** Ownership value emitted by the generated MainThread protocol table or the explicit runtime classification. */
export type ReplyOwner =
	| "StockRenderer"
	| "Mountain"
	| "Deferred"
	| "Split"
	| "Unclassified";

/** How Cocoon answers the ext-host request. */
export type StockReplyMode = "None" | "AwaitRenderer";

/** How Cocoon forwards the request to Mountain. */
export type MountainReplyMode = "None" | "RelayResult";

/** One resolved reply-routing decision for a MainThread method. */
export interface ReplyRoute {
	readonly Owner: ReplyOwner;

	readonly RawRelay: boolean;

	readonly MountainForward: boolean;

	readonly StockReply: StockReplyMode;

	readonly MountainReply: MountainReplyMode;

	readonly Deferred: boolean;

	readonly Register: boolean;

	readonly Reason: string;

	readonly Shape?: string;

	readonly Method?: string;
}
