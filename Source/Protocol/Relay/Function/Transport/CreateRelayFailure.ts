/**
 * # Cocoon/Source/Protocol/Relay/Function/Transport/CreateRelayFailure.ts: creates a Relay Error carrying a typed ErrorTaxonomy code.
 *
 * @module Protocol/Relay/Function/Transport/CreateRelayFailure
 */

import type { ErrorCode } from "@codeeditorland/common/Target/Function/ErrorTaxonomy.js";

/** Error shape serialized by the ext-host RPC protocol with a typed `code`. */
export interface RelayFailure extends Error {
	code: ErrorCode;
}

/** Creates a Relay failure with the historical message and a typed code. */
export default (Code: ErrorCode, Message: string): RelayFailure => {
	const Failure = new Error(Message) as RelayFailure;

	if (Code === "common.transport.cancelled") Failure.name = "Canceled";

	if (Code === "common.transport.timeout") Failure.name = "Timeout";

	Failure.code = Code;

	return Failure;
};
