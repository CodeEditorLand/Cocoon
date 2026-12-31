/**
 * # Cocoon/Source/Protocol/Reply/Interface/ReplyRoute.ts: typed reply-routing decision for one MainThread request.
 *
 * @module Protocol/Reply/Interface/ReplyRoute
 */

import { CreateContainer } from "@codeeditorland/common/Target/Function/Container.js";

import type {
	Container,
	Kind,
	NoFacets,
} from "@codeeditorland/common/Target/Function/Container.js";

/** Ownership value emitted by the generated MainThread protocol table or the explicit runtime classification. */
export type ReplyOwner =
	"StockRenderer" | "Mountain" | "Deferred" | "Split" | "Unclassified";

/** How Cocoon answers the ext-host request. */
export type StockReplyMode = "None" | "AwaitRenderer";

/** How Cocoon forwards the request to Mountain. */
export type MountainReplyMode = "None" | "RelayResult";

/** Typed body of one resolved reply-routing decision Container row. */
export interface ReplyRouteBody {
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

export interface ReplyRouteKind extends Kind {
	readonly Body: ReplyRouteBody;

	readonly Name: "ReplyRoute";

	readonly Facets: NoFacets;
}

/** One resolved reply-routing decision Container row for a MainThread method. */
export type ReplyRoute = Container<ReplyRouteKind>;

/** Build one resolved reply-routing decision Container row. */
export const CreateReplyRoute = (Body: ReplyRouteBody): ReplyRoute =>
	CreateContainer<ReplyRouteKind>(
		`ReplyRoute:${Body.Method ?? Body.Shape ?? "Route"}:${Body.Owner}`,

		Body,
	);
