/**
 * # Cocoon/Source/Protocol/Reply/Interface/ReplyEnvelope.ts: typed result/exception envelope for one correlated reply.
 *
 * @module Protocol/Reply/Interface/ReplyEnvelope
 */

import type { ErrorWire } from "@codeeditorland/common/Target/Function/ErrorTaxonomy.js";

import type { Origin } from "@codeeditorland/common/Target/Function/Origin.js";

import type { ReplyOwner } from "./ReplyRoute.js";

/** Which side produced the reply. */
export type ReplySource = "StockRenderer" | "Mountain" | "Cocoon";

/** Typed result/exception envelope correlated to one ext-host request. */
export interface ReplyEnvelope {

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
