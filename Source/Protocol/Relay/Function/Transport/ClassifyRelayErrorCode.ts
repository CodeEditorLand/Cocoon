/**
 * # Cocoon/Source/Protocol/Relay/Function/Transport/ClassifyRelayErrorCode.ts: maps a Mountain GenericResponse error code to a typed ErrorTaxonomy code.
 *
 * @module Protocol/Relay/Function/Transport/ClassifyRelayErrorCode
 */

import type { ErrorCode } from "@codeeditorland/common/Target/Function/ErrorTaxonomy.js";

/** Maps one Mountain JSON-RPC-style error code to the shared error taxonomy. */
export default (Code: number): ErrorCode => {
	if (Code === -32800) return "common.transport.cancelled";

	if (Code === -32601) return "common.rpc.method-not-found";

	if (Code === -32602) return "common.argument.invalid";

	if (Code === -32700) return "common.serialization.failed";

	return "common.rpc.handler-failed";
};
