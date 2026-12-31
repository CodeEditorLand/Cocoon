/**
 * # Cocoon/Source/Protocol/Validation/ValidatedExtHostFrame.ts: decoded shape of an accepted ext-host RPCProtocol frame.
 *
 * @module Protocol/Validation/ValidatedExtHostFrame
 *
 * ## Contract
 *
 * - Every accepted frame is one canonical Container row; typed fields live in
 *   `.Body`, and the `Body.Kind` discriminant selects the row variant.
 * - `Kind: "Request"` covers message types 1-4 (JSON arguments with or without
 *   cancellation, mixed arguments with or without cancellation). `Arguments`
 *   are decoded: JSON strings are parsed, `VSBuffer` arguments are
 *   `Uint8Array` views, and `SerializedObjectWithBuffers` arguments yield
 *   their parsed JSON value (buffer references are not restored here).
 * - Empty control/reply frames are `Acknowledged` (5), `Cancel` (6),
 *   `ReplyOKEmpty` (7), and `ReplyErrEmpty` (12).
 * - `ReplyOKVSBuffer` (8) carries the raw buffer view; `ReplyOKJSON` (9) and
 *   `ReplyErrError` (11) carry the parsed JSON value; `ReplyOKJSONWithBuffers`
 *   (10) carries the parsed JSON value and the raw buffers.
 */

import { CreateContainer } from "@codeeditorland/common/Target/Function/Container.js";

import type {
	Container,
	Kind,
	NoFacets,
} from "@codeeditorland/common/Target/Function/Container.js";

/** Typed body of one decoded ext-host request frame Container row. */
export interface ValidatedRequestFrameBody {
	readonly Kind: "Request";

	readonly MessageType: 1 | 2 | 3 | 4;

	readonly RequestID: number;

	readonly RPCID: number;

	readonly Method: string;

	readonly Arguments: readonly unknown[];
}

export interface ValidatedRequestFrameKind extends Kind {
	readonly Body: ValidatedRequestFrameBody;

	readonly Name: "ValidatedRequestFrame";

	readonly Facets: NoFacets;
}

export type ValidatedRequestFrame = Container<ValidatedRequestFrameKind>;

/** Typed body of one decoded empty control/reply frame Container row. */
export interface ValidatedEmptyFrameBody {
	readonly Kind: "Acknowledged" | "Cancel" | "ReplyOKEmpty" | "ReplyErrEmpty";

	readonly MessageType: 5 | 6 | 7 | 12;

	readonly RequestID: number;
}

export interface ValidatedEmptyFrameKind extends Kind {
	readonly Body: ValidatedEmptyFrameBody;

	readonly Name: "ValidatedEmptyFrame";

	readonly Facets: NoFacets;
}

export type ValidatedEmptyFrame = Container<ValidatedEmptyFrameKind>;

export interface ValidatedReplyOKVSBufferFrameBody {
	readonly Kind: "ReplyOKVSBuffer";

	readonly MessageType: 8;

	readonly RequestID: number;

	readonly Value: Uint8Array;
}

export interface ValidatedReplyOKVSBufferFrameKind extends Kind {
	readonly Body: ValidatedReplyOKVSBufferFrameBody;

	readonly Name: "ValidatedReplyOKVSBufferFrame";

	readonly Facets: NoFacets;
}

export type ValidatedReplyOKVSBufferFrame =
	Container<ValidatedReplyOKVSBufferFrameKind>;

export interface ValidatedReplyOKJSONFrameBody {
	readonly Kind: "ReplyOKJSON";

	readonly MessageType: 9;

	readonly RequestID: number;

	readonly Value: unknown;
}

export interface ValidatedReplyOKJSONFrameKind extends Kind {
	readonly Body: ValidatedReplyOKJSONFrameBody;

	readonly Name: "ValidatedReplyOKJSONFrame";

	readonly Facets: NoFacets;
}

export type ValidatedReplyOKJSONFrame = Container<ValidatedReplyOKJSONFrameKind>;

export interface ValidatedReplyOKJSONWithBuffersFrameBody {
	readonly Kind: "ReplyOKJSONWithBuffers";

	readonly MessageType: 10;

	readonly RequestID: number;

	readonly Value: unknown;

	readonly Buffers: readonly Uint8Array[];
}

export interface ValidatedReplyOKJSONWithBuffersFrameKind extends Kind {
	readonly Body: ValidatedReplyOKJSONWithBuffersFrameBody;

	readonly Name: "ValidatedReplyOKJSONWithBuffersFrame";

	readonly Facets: NoFacets;
}

export type ValidatedReplyOKJSONWithBuffersFrame =
	Container<ValidatedReplyOKJSONWithBuffersFrameKind>;

export interface ValidatedReplyErrorErrorFrameBody {
	readonly Kind: "ReplyErrError";

	readonly MessageType: 11;

	readonly RequestID: number;

	readonly Value: unknown;
}

export interface ValidatedReplyErrorErrorFrameKind extends Kind {
	readonly Body: ValidatedReplyErrorErrorFrameBody;

	readonly Name: "ValidatedReplyErrorErrorFrame";

	readonly Facets: NoFacets;
}

export type ValidatedReplyErrorErrorFrame =
	Container<ValidatedReplyErrorErrorFrameKind>;

export type ValidatedExtHostFrameBody =
	| ValidatedRequestFrameBody
	| ValidatedEmptyFrameBody
	| ValidatedReplyOKVSBufferFrameBody
	| ValidatedReplyOKJSONFrameBody
	| ValidatedReplyOKJSONWithBuffersFrameBody
	| ValidatedReplyErrorErrorFrameBody;

export type ValidatedExtHostFrame =
	| ValidatedRequestFrame
	| ValidatedEmptyFrame
	| ValidatedReplyOKVSBufferFrame
	| ValidatedReplyOKJSONFrame
	| ValidatedReplyOKJSONWithBuffersFrame
	| ValidatedReplyErrorErrorFrame;

/** Build the canonical Container row for one decoded frame body. */
export const CreateValidatedExtHostFrame = (
	Body: ValidatedExtHostFrameBody,
): ValidatedExtHostFrame => {
	const NoticeID = `ValidatedExtHostFrame:${Body.Kind}:${Body.MessageType}:${Body.RequestID}`;

	switch (Body.Kind) {
		case "Request":
			return CreateContainer<ValidatedRequestFrameKind>(NoticeID, Body);

		case "Acknowledged":
		case "Cancel":
		case "ReplyOKEmpty":
		case "ReplyErrEmpty":
			return CreateContainer<ValidatedEmptyFrameKind>(NoticeID, Body);

		case "ReplyOKVSBuffer":
			return CreateContainer<ValidatedReplyOKVSBufferFrameKind>(NoticeID, Body);

		case "ReplyOKJSON":
			return CreateContainer<ValidatedReplyOKJSONFrameKind>(NoticeID, Body);

		case "ReplyOKJSONWithBuffers":
			return CreateContainer<ValidatedReplyOKJSONWithBuffersFrameKind>(
				NoticeID,

				Body,
			);

		case "ReplyErrError":
			return CreateContainer<ValidatedReplyErrorErrorFrameKind>(NoticeID, Body);
	}
};
