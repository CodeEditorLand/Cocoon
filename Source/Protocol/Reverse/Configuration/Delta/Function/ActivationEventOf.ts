/**
 * # Cocoon/Source/Protocol/Reverse/Configuration/Delta/Function/ActivationEventOf.ts: ActivationEventOf.
 *
 * @module Protocol/Reverse/Configuration/Delta/Function/ActivationEventOf
 */

import { GrpcError, GrpcStatus } from "../../../../Server.js";

/** Extracts the activation event from a `$activateByEvent` payload. */

export default (Payload: any): string => {
	const Event =
		typeof Payload === "string"
			? Payload
			: typeof Payload?.activationEvent === "string"
				? Payload.activationEvent
				: typeof Payload?.[0] === "string"
					? Payload[0]
					: undefined;

	if (!Event) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			"Cocoon:Reverse:MissingActivationEvent:$activateByEvent",
		);
	}

	return Event;
};
