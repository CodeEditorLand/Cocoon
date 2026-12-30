/**
 * # Cocoon/Source/Protocol/Relay/Function/Address/RelayAddress.ts: loopback `host:port` of Mountain's Vine gRPC server.
 *
 * @module Protocol/Relay/Function/Address/RelayAddress
 */

import { MountaingRPC_DefaultPort } from "@codeeditorland/common/Generated/Endpoint/Constants.js";

import { ReadEnvironmentText } from "@codeeditorland/common/Generated/EnvironmentRegistry/Reader.js";

import {
	MOUNTAIN_GRPC_PORT,
	ReadLandMountaingRPC,
	ReadMountaingRPCHost,
} from "@codeeditorland/common/Generated/EnvironmentRegistry/Cocoon.js";

/** Loopback `host:port` of Mountain's Vine gRPC server. */
export default (): string => {

	const Full = ReadLandMountaingRPC()?.trim();

	if (Full && Full.length > 0) {
		return Full.replace(/^https?:\/\//, "").replace(/\/$/, "");
	}

	return `${ReadMountaingRPCHost()?.trim() || "127.0.0.1"}:${ReadEnvironmentText(MOUNTAIN_GRPC_PORT)?.trim() || String(MountaingRPC_DefaultPort)}`;
};
