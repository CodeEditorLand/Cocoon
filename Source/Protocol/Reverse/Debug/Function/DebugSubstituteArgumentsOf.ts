/**
 * # Cocoon/Source/Protocol/Reverse/Debug/Function/DebugSubstituteArgumentsOf.ts: DebugSubstituteArgumentsOf.
 *
 * @module Protocol/Reverse/Debug/Function/DebugSubstituteArgumentsOf
 */

import RequiredUriOf from "../../Documents/Function/RequiredUriOf.js";

/** Extracts `[folderUri, config]` for `$substituteVariables`. */

export default (
	Payload: any,

	Method: string,
): { FolderUri: any; Configuration: any } => {
	let FolderRaw: any;

	let Configuration: any;

	if (Array.isArray(Payload)) {
		FolderRaw = Payload[0];

		Configuration = Payload[1];
	} else if (Payload && typeof Payload === "object") {
		FolderRaw = Payload.folderUri ?? Payload.folder;

		Configuration = Payload.configuration ?? Payload.config;
	}

	const FolderUri =
		FolderRaw === undefined || FolderRaw === null
			? undefined
			: RequiredUriOf(FolderRaw, Method);

	return { Configuration: Configuration ?? {}, FolderUri };
};
