/**
 * # Cocoon/Source/Protocol/Relay/Function/Address/RelayAddress.ts: loopback `host:port` of Mountain's Vine gRPC server.
 *
 * @module Protocol/Relay/Function/Address/RelayAddress
 */

import { MountainGRPC_DefaultPort } from "@codeeditorland/common/Generated/Endpoint.js";

/** Loopback `host:port` of Mountain's Vine gRPC server. */
export default (): string => {
	const Full = process.env["LAND_MOUNTAIN_GRPC"]?.trim();

	if (Full && Full.length > 0) {
		return Full.replace(/^https?:\/\//, "").replace(/\/$/, "");
	}

	return `${process.env["MOUNTAIN_GRPC_HOST"]?.trim() || "127.0.0.1"}:${process.env["MOUNTAIN_GRPC_PORT"]?.trim() || String(MountainGRPC_DefaultPort)}`;
};
