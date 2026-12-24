/**
 * # Cocoon/Source/Protocol/Reverse/Testing/Function/ControllerIdOf.ts: ControllerIdOf.
 *
 * @module Protocol/Reverse/Testing/Function/ControllerIdOf
 */

import { GrpcError, GrpcStatus } from "../../../Server.js";

/** Extracts a required test-controller id. */

export default (Payload: any, Method: string): string => {
	const Raw =
		Payload?.controllerId ??
		Payload?.controllerIdentifier ??
		Payload?.controllerID ??
		Payload?.id ??
		(typeof Payload === "string"
			? Payload
			: Array.isArray(Payload)
				? Payload[0]
				: undefined);

	if (typeof Raw === "string" && Raw.length > 0) return Raw;

	if (typeof Raw === "number" && Number.isFinite(Raw)) return String(Raw);

	throw new GrpcError(
		GrpcStatus.InvalidArgument,

		`Cocoon:Reverse:MissingControllerId:${Method}`,
	);
};
