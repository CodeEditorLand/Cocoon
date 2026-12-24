/**
 * # Cocoon/Source/Protocol/Reverse/Activate/Function/ActivateReasonOf.ts: ActivateReasonOf.
 *
 * @module Protocol/Reverse/Activate/Function/ActivateReasonOf
 */

/** Builds the vanilla `ExtensionActivationReason` for `$activate`. */

export default (
	Payload: any,

	ExtensionID: string,): {
	startup: boolean;

	extensionId: { value: string };

	activationEvent: string;
} => {
	const RawReason = Array.isArray(Payload)
		? Payload[1]
		: Payload && typeof Payload === "object"
			? Payload.reason
			: undefined;

	const ReasonObject =
		RawReason && typeof RawReason === "object" && !Array.isArray(RawReason)
			? RawReason
			: {};

	const Event =
		typeof RawReason === "string"
			? RawReason
			: typeof ReasonObject.activationEvent === "string"
				? ReasonObject.activationEvent
				: "*";

	const RootID =
		typeof ReasonObject.extensionId === "string"
			? ReasonObject.extensionId
			: ReasonObject.extensionId &&
				  typeof ReasonObject.extensionId === "object" &&
				  typeof ReasonObject.extensionId.value === "string"
				? ReasonObject.extensionId.value
				: ExtensionID;

	return {
		activationEvent: Event,

		extensionId: { value: RootID },

		startup: ReasonObject.startup === true,
	};
};
