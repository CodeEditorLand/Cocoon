/**
 * # Cocoon/Source/Protocol/Reverse/LowFrequency/Function/LowFrequencyHandleOf.ts: LowFrequencyHandleOf.
 *
 * @module Protocol/Reverse/LowFrequency/Function/LowFrequencyHandleOf
 */

/** Normalizes a provider handle that may arrive as a DTO or a number. */

export default (Raw: any): number => {

	const NumberValue = Number(
		Raw && typeof Raw === "object"
			? (Raw.value ?? Raw.Value ?? Raw.handle ?? Raw.Handle)
			: Raw,
	);

	return Number.isFinite(NumberValue) ? NumberValue : 0;
};
