/**
 * # Cocoon/Source/Protocol/Validation/FrameDiagnostic.ts: structured diagnostic emitted when an ext-host RPC frame is rejected.
 *
 * @module Protocol/Validation/FrameDiagnostic
 *
 * ## Contract
 *
 * - Every rejected frame carries at least one `FrameDiagnostic`.
 * - `Code` is a stable machine-readable token, `Offset` is a non-negative byte
 *   offset into the rejected frame (or `-1` when no offset applies), and
 *   `Message` is a human-readable explanation without payload contents.
 */

export type FrameDiagnosticCode =
	| "EmptyFrame"
	| "InvalidInput"
	| "FrameTooLarge"
	| "TruncatedHeader"
	| "UnsupportedMessageType"
	| "TruncatedRequest"
	| "EmptyMethod"
	| "MethodTooLong"
	| "InvalidUTF8Method"
	| "InvalidMethodCharacter"
	| "ArgumentTooLong"
	| "TruncatedArguments"
	| "InvalidUTF8Arguments"
	| "MalformedJSON"
	| "NonArrayArguments"
	| "ForbiddenJSONKey"
	| "JSONDepthExceeded"
	| "MixedArgumentCountExceeded"
	| "UnknownMixedArgumentType"
	| "BufferTooLarge"
	| "BufferCountExceeded"
	| "TruncatedReply"
	| "InvalidUTF8Reply"
	| "MalformedReplyJSON"
	| "TrailingBytes"
	| "UnexpectedFailure";

export interface FrameDiagnostic {

	readonly Code: FrameDiagnosticCode;

	readonly Severity: "Error";

	readonly Offset: number;

	readonly Message: string;
}
