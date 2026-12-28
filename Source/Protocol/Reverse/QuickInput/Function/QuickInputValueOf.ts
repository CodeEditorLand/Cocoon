/**
 * # Cocoon/Source/Protocol/Reverse/QuickInput/Function/QuickInputValueOf.ts: QuickInputValueOf.
 *
 * @module Protocol/Reverse/QuickInput/Function/QuickInputValueOf
 */

/** Extracts a quick-input text value (bare string or `{ value }`). */

export default (Payload: any): string => {

	if (typeof Payload === "string") return Payload;

	const Raw = Payload?.value ?? Payload?.input ?? Payload?.[0];

	return typeof Raw === "string" ? Raw : Raw === undefined ? "" : String(Raw);
};
