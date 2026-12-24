/**
 * # Cocoon/Source/Protocol/Reverse/FileSystem/Fs/Function/FsOptionsOf.ts: FsOptionsOf.
 *
 * @module Protocol/Reverse/FileSystem/Fs/Function/FsOptionsOf
 */

/** Extracts a plain options object from a file-system request payload. */

export default (Payload: any): any => {
	const Record =
		Array.isArray(Payload) && Payload[0] && typeof Payload[0] === "object"
			? Payload[0]
			: Payload;

	const Raw =
		Record && typeof Record === "object"
			? (Record.options ?? Record.opts)
			: undefined;

	return Raw && typeof Raw === "object" && !Array.isArray(Raw)
		? { ...Raw }
		: {};
};
