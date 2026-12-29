/**
 * # Cocoon/Source/Protocol/Relay/Function/Transport/ClassifyRelayStatus.ts: maps a gRPC status string to a typed ErrorTaxonomy code.
 *
 * @module Protocol/Relay/Function/Transport/ClassifyRelayStatus
 */

import { ErrorCode } from "@codeeditorland/common/Target/Function/ErrorTaxonomy/Constants.js";

/** Maps one gRPC status code string to the shared error taxonomy. */
export default (Status: string): ErrorCode => {
	if (Status === "1") return ErrorCode.Cancelled;

	if (Status === "4") return ErrorCode.Timeout;

	if (Status === "12") return ErrorCode.NotImplemented;

	if (Status === "14") return ErrorCode.Unavailable;

	return ErrorCode.HandlerFailed;
};
