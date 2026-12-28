/**
 * # Cocoon/Source/Protocol/Relay/Function/Address/RelayAddress.ts: loopback `host:port` of Mountain's Vine gRPC server.
 *
 * @module Protocol/Relay/Function/Address/RelayAddress
 */

import { MountainGRPC_DefaultPort } from "@codeeditorland/common/Generated/Endpoint.js";

import {
	MOUNTAIN_GRPC_PORT,
	ReadEnvironmentText,
	ReadLandMountainGRPC,
	ReadMountainGRPCHost,
} from "@codeeditorland/common/Generated/EnvironmentRegistry.js";

/** Loopback `host:port` of Mountain's Vine gRPC server. */
export default (): string => {

	const Full = ReadLandMountainGRPC()?.trim();

	if (Full && Full.length > 0) {
		return Full.replace(/^https?:\/\//, "").replace(/\/$/, "");
	}

	return `${ReadMountainGRPCHost()?.trim() || "127.0.0.1"}:${ReadEnvironmentText(MOUNTAIN_GRPC_PORT)?.trim() || String(MountainGRPC_DefaultPort)}`;
};
