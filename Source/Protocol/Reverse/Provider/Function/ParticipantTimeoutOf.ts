/**
 * # Cocoon/Source/Protocol/Reverse/Provider/Function/ParticipantTimeoutOf.ts: ParticipantTimeoutOf.
 *
 * @module Protocol/Reverse/Provider/Function/ParticipantTimeoutOf
 */

/** Reads the participant timeout from the will-operation payload. */

export default (Payload: any): number => {

	const Raw = Array.isArray(Payload)

		? Payload[2]
		: (Payload?.timeout ?? Payload?.timeoutMs);

	return typeof Raw === "number" && Number.isFinite(Raw) && Raw > 0
		? Raw
		: 5000;
};
