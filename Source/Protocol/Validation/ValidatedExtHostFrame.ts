/**
 * # Cocoon/Source/Protocol/Validation/ValidatedExtHostFrame.ts: decoded shape of an accepted ext-host RPCProtocol frame.
 *
 * @module Protocol/Validation/ValidatedExtHostFrame
 *
 * ## Contract
 *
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

export interface ValidatedRequestFrame {

	readonly Kind: "Request";

	readonly MessageType: 1 | 2 | 3 | 4;

	readonly RequestID: number;

	readonly RPCID: number;

	readonly Method: string;

	readonly Arguments: readonly unknown[];
}

export interface ValidatedEmptyFrame {

	readonly Kind: "Acknowledged" | "Cancel" | "ReplyOKEmpty" | "ReplyErrEmpty";

	readonly MessageType: 5 | 6 | 7 | 12;

	readonly RequestID: number;
}

export interface ValidatedReplyOKVSBufferFrame {

	readonly Kind: "ReplyOKVSBuffer";

	readonly MessageType: 8;

	readonly RequestID: number;

	readonly Value: Uint8Array;
}

export interface ValidatedReplyOKJSONFrame {

	readonly Kind: "ReplyOKJSON";

	readonly MessageType: 9;

	readonly RequestID: number;

	readonly Value: unknown;
}

export interface ValidatedReplyOKJSONWithBuffersFrame {

	readonly Kind: "ReplyOKJSONWithBuffers";

	readonly MessageType: 10;

	readonly RequestID: number;

	readonly Value: unknown;

	readonly Buffers: readonly Uint8Array[];
}

export interface ValidatedReplyErrErrorFrame {

	readonly Kind: "ReplyErrError";

	readonly MessageType: 11;

	readonly RequestID: number;

	readonly Value: unknown;
}

export type ValidatedExtHostFrame =
	| ValidatedRequestFrame
	| ValidatedEmptyFrame
	| ValidatedReplyOKVSBufferFrame
	| ValidatedReplyOKJSONFrame
	| ValidatedReplyOKJSONWithBuffersFrame
	| ValidatedReplyErrErrorFrame;
