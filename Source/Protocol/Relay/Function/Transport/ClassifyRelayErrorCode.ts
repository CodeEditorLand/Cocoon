/**
 * # Cocoon/Source/Protocol/Relay/Function/Transport/ClassifyRelayErrorCode.ts: maps a Mountain GenericResponse error code to a typed ErrorTaxonomy code.
 *
 * @module Protocol/Relay/Function/Transport/ClassifyRelayErrorCode
 */

import { ErrorCode } from "@codeeditorland/common/Target/Function/ErrorTaxonomy/Constants.js";

/** Maps one Mountain JSON-RPC-style error code to the shared error taxonomy. */
export default (Code: number): ErrorCode => {
	if (Code === -32800) return ErrorCode.Cancelled;

	if (Code === -32601) return ErrorCode.MethodNotFound;

	if (Code === -32602) return ErrorCode.InvalidArgument;

	if (Code === -32700) return ErrorCode.SerializationError;

	return ErrorCode.HandlerFailed;
};
