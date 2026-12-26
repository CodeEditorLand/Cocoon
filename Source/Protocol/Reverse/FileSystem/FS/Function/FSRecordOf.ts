/**
 * # Cocoon/Source/Protocol/Reverse/FileSystem/FS/Function/FSRecordOf.ts: FSRecordOf.
 *
 * @module Protocol/Reverse/FileSystem/FS/Function/FSRecordOf
 */

/** Unwraps a file-system request payload object. */

export default (Payload: any): any => {

	if (
		Array.isArray(Payload) &&
		Payload[0] &&
		typeof Payload[0] === "object" &&
		!Array.isArray(Payload[0])
	) {
		return Payload[0];
	}

	return Payload && typeof Payload === "object" && !Array.isArray(Payload)

		? Payload
		: {};
};
