/**
 * # Cocoon/Source/Protocol/Reverse/QuickInput/Function/QuickInputHandlesOf.ts: QuickInputHandlesOf.
 *
 * @module Protocol/Reverse/QuickInput/Function/QuickInputHandlesOf
 */

/** Extracts the item-handle list from an active/selection change payload. */

export default (Payload: any): number[] => {

	const Raw = Array.isArray(Payload)

		? Payload
		: (Payload?.handles ??
			Payload?.items ??
			(Array.isArray(Payload?.[1]) ? Payload[1] : []));

	return (Array.isArray(Raw) ? Raw : [])
		.map((Handle: any) =>
			typeof Handle === "number" ? Handle : Number(Handle),
		)
		.filter((Handle: number) => Number.isFinite(Handle));
};
