/**
 * # Cocoon/Source/Protocol/Reverse/QuickInput/Function/QuickInputCheckedOf.ts: QuickInputCheckedOf.
 *
 * @module Protocol/Reverse/QuickInput/Function/QuickInputCheckedOf
 */

/** Extracts the optional toggle checked state of a quick-input button. */

export default (Payload: any): boolean | undefined => {

	return typeof Payload?.checked === "boolean" ? Payload.checked : undefined;
};
