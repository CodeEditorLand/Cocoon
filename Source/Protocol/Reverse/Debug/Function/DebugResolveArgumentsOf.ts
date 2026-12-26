/**
 * # Cocoon/Source/Protocol/Reverse/Debug/Function/DebugResolveArgumentsOf.ts: DebugResolveArgumentsOf.
 *
 * @module Protocol/Reverse/Debug/Function/DebugResolveArgumentsOf
 */

import RequiredURIOf from "../../Documents/Function/RequiredURIOf.js";

import DebugHandleOf from "./DebugHandleOf.js";

/**
 * Extracts `[configProviderHandle, folderUri, configuration]` for the
 * configuration-provider reverse calls. Both the vanilla
 * `ExtHostDebugService.$resolveDebugConfiguration*` names and the legacy
 * `ExtHostDebug$*` aliases use this shape.
 */

export default (
	Payload: any,

	Method: string,
): { Handle: number; FolderUri: any; Configuration: any } => {

	let HandleRaw: any;

	let FolderRaw: any;

	let Configuration: any;

	if (Array.isArray(Payload)) {
		if (Payload.length >= 3) {
			HandleRaw = Payload[0];

			FolderRaw = Payload[1];

			Configuration = Payload[2];
		}
	} else if (Payload && typeof Payload === "object") {
		HandleRaw = Payload.configProviderHandle ?? Payload.handle;

		FolderRaw = Payload.folderUri ?? Payload.folder;

		Configuration =
			Payload.debugConfiguration ??
			Payload.configuration ??
			Payload.config;
	}

	const Handle = DebugHandleOf(HandleRaw, Method);

	const FolderUri =
		FolderRaw === undefined || FolderRaw === null
			? undefined
			: RequiredURIOf(FolderRaw, Method);

	return { Configuration: Configuration ?? {}, FolderUri, Handle };
};
