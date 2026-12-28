/**
 * # Cocoon/Source/Protocol/Reverse/LowFrequency/Function/ActiveWindowHandleOf.ts: ActiveWindowHandleOf.
 *
 * @module Protocol/Reverse/LowFrequency/Function/ActiveWindowHandleOf
 */

/** Normalizes the `$onDidChangeActiveNativeWindowHandle` handle. */

export default (Payload: any): string | undefined => {

	const Raw = Array.isArray(Payload)

		? Payload[0]
		: Payload && typeof Payload === "object"
			? (Payload.handle ??
				Payload.windowHandle ??
				Payload.activeNativeWindowHandle)

			: Payload;

	if (Raw === null || Raw === undefined) return undefined;

	return typeof Raw === "string" ? Raw : String(Raw);
};
