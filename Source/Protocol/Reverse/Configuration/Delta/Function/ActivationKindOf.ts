/**
 * # Cocoon/Source/Protocol/Reverse/Configuration/Delta/Function/ActivationKindOf.ts: ActivationKindOf.
 *
 * @module Protocol/Reverse/Configuration/Delta/Function/ActivationKindOf
 */

/** Extracts the activation kind (`0` Normal, `1` Immediate; default `0`). */

export default (Payload: any): number => {

	const Kind =
		Payload && typeof Payload === "object"
			? Payload.activationKind
			: undefined;

	return typeof Kind === "number" && Number.isFinite(Kind) ? Kind : 0;
};
