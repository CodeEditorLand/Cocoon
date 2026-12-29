/**
 * # Cocoon/Source/Protocol/Reply/Function/CreateReplyError.ts: creates an Error carrying a typed ErrorTaxonomy code.
 *
 * @module Protocol/Reply/Function/CreateReplyError
 */

import { ErrorCode } from "@codeeditorland/common/Target/Function/ErrorTaxonomy/Constants.js";

/** Error shape understood by `SerializeError` and by the ext-host RPC serialization. */
export interface ReplyRoutingError extends Error {
	code: ErrorCode;

	details?: Record<string, string>;
}

const NameOf = (Code: ErrorCode): string => {
	if (Code === ErrorCode.Cancelled) return "Canceled";

	if (Code === ErrorCode.Timeout) return "Timeout";

	return "ReplyRoutingError";
};

/** Creates an Error with `code` and `details` so serialization preserves the typed code. */
export default (
	Code: ErrorCode,

	Message: string,

	Details?: Readonly<Record<string, string>>,

	Name?: string,
): ReplyRoutingError => {
	const Failure = new Error(Message) as ReplyRoutingError;

	Failure.name = Name ?? NameOf(Code);

	Failure.code = Code;

	if (Details) Failure.details = { ...Details };

	return Failure;
};
