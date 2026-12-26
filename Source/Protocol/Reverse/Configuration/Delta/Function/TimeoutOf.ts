/**
 * # Cocoon/Source/Protocol/Reverse/Configuration/Delta/Function/TimeoutOf.ts: TimeoutOf.
 *
 * @module Protocol/Reverse/Configuration/Delta/Function/TimeoutOf
 */

/** Extracts the long-poll timeout from a poll payload (capped at 20 s). */

export default (Payload: any): number => {

	const Raw = Payload?.timeoutMs ?? Payload?.timeout ?? Payload?.timeoutMS;

	return typeof Raw === "number" && Number.isFinite(Raw)

		? Math.max(0, Math.min(Raw, 20000))

		: 15000;
};
