/**
 * # Cocoon/Source/Protocol/Relay/Function/Transport/ClassifyRelayStatus.ts: maps a gRPC status string to a typed ErrorTaxonomy code.
 *
 * @module Protocol/Relay/Function/Transport/ClassifyRelayStatus
 */

import type { ErrorCode } from "@codeeditorland/common/Target/Function/ErrorTaxonomy.js";

/** Maps one gRPC status code string to the shared error taxonomy. */
export default (Status: string): ErrorCode => {
	if (Status === "1") return "common.transport.cancelled";

	if (Status === "4") return "common.transport.timeout";

	if (Status === "12") return "common.feature.not-implemented";

	if (Status === "14") return "common.transport.unavailable";

	return "common.rpc.handler-failed";
};
