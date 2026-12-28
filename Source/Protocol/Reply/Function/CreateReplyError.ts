/**
 * # Cocoon/Source/Protocol/Reply/Function/CreateReplyError.ts: creates an Error carrying a typed ErrorTaxonomy code.
 *
 * @module Protocol/Reply/Function/CreateReplyError
 */

import type { ErrorCode } from "@codeeditorland/common/Target/Function/ErrorTaxonomy.js";

/** Error shape understood by `SerializeError` and by the ext-host RPC serialization. */
export interface ReplyRoutingError extends Error {
	code: ErrorCode;

	details?: Record<string, string>;
}

const NameOf = (Code: ErrorCode): string => {
	if (Code === "common.transport.cancelled") return "Canceled";

	if (Code === "common.transport.timeout") return "Timeout";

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
