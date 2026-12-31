/**
 * # Cocoon/Source/Protocol/Validation/FrameDiagnostic.ts: structured diagnostic emitted when an ext-host RPC frame is rejected.
 *
 * @module Protocol/Validation/FrameDiagnostic
 *
 * ## Contract
 *
 * - Every rejected frame carries at least one `FrameDiagnostic` Container row
 *   (`Container<FrameDiagnosticKind>`) whose typed fields live in `.Body`.
 * - `Code` is a stable machine-readable token, `Offset` is a non-negative byte
 *   offset into the rejected frame (or `-1` when no offset applies), and
 *   `Message` is a human-readable explanation without payload contents.
 * - `CreateFrameDiagnostic` is the one constructor; identity is
 *   `FrameDiagnostic:<Code>:<Offset>`.
 */

import { CreateContainer } from "@codeeditorland/common/Target/Function/Container.js";

import type {
	Container,
	Kind,
	NoFacets,
} from "@codeeditorland/common/Target/Function/Container.js";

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

/** Typed body of one rejected-frame diagnostic Container row. */
export interface FrameDiagnosticBody {
	readonly Code: FrameDiagnosticCode;

	readonly Severity: "Error";

	readonly Offset: number;

	readonly Message: string;
}

/** Kind schema of one rejected-frame diagnostic Container row. */
export interface FrameDiagnosticKind extends Kind {
	readonly Body: FrameDiagnosticBody;

	readonly Name: "FrameDiagnostic";

	readonly Facets: NoFacets;
}

/** Structured diagnostic Container row for one rejected ext-host frame. */
export type FrameDiagnostic = Container<FrameDiagnosticKind>;

/** Build one diagnostic Container row with deterministic identity. */
export const CreateFrameDiagnostic = (
	Code: FrameDiagnosticCode,

	Offset: number,

	Message: string,
): FrameDiagnostic =>
	CreateContainer<FrameDiagnosticKind>(
		`FrameDiagnostic:${Code}:${Offset}`,

		{ Code, Message, Offset, Severity: "Error" },
	);
