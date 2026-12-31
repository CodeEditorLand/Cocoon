/**
 * # Cocoon/Source/Protocol/Reply/Interface/ReplyEnvelope.ts: typed result/exception envelope for one correlated reply.
 *
 * @module Protocol/Reply/Interface/ReplyEnvelope
 *
 * ## Contract
 *
 * - `ReplyEnvelope` is the canonical `Container<ReplyEnvelopeKind>` row; typed
 *   fields live in `.Body`, and `CreateReplyEnvelope` builds the row.
 */

import { CreateContainer } from "@codeeditorland/common/Target/Function/Container.js";

import type {
	Container,
	Kind,
	NoFacets,
} from "@codeeditorland/common/Target/Function/Container.js";

import type { ErrorWire } from "@codeeditorland/common/Target/Function/ErrorTaxonomy.js";

import type { Origin } from "@codeeditorland/common/Target/Function/Origin.js";

import type { ReplyOwner } from "./ReplyRoute.js";

/** Which side produced the reply. */
export type ReplySource = "StockRenderer" | "Mountain" | "Cocoon";

/** Typed body of one correlated reply envelope Container row. */
export interface ReplyEnvelopeBody {
	readonly Kind: "Result" | "Exception";

	readonly Value?: unknown;

	readonly Error?: ErrorWire;

	readonly RequestID: number;

	readonly Generation: number;

	readonly Surface: string;

	readonly Method: string;

	readonly RequestOrigin: Origin;

	readonly ReplySource: ReplySource;

	readonly Route: ReplyOwner;
}

export interface ReplyEnvelopeKind extends Kind {
	readonly Body: ReplyEnvelopeBody;

	readonly Name: "ReplyEnvelope";

	readonly Facets: NoFacets;
}

/** Typed result/exception envelope Container row correlated to one ext-host request. */
export type ReplyEnvelope = Container<ReplyEnvelopeKind>;

/** Build one correlated reply envelope Container row. */
export const CreateReplyEnvelope = (
	Body: ReplyEnvelopeBody,
): ReplyEnvelope =>
	CreateContainer<ReplyEnvelopeKind>(
		`ReplyEnvelope:${Body.RequestID}:${Body.Kind}:${Body.Generation}`,

		Body,
	);
