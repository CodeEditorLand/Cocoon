/**
 * # Cocoon/Source/Protocol/Reverse/Debug/Function/DebugConfigurationsArgumentsOf.ts: DebugConfigurationsArgumentsOf.
 *
 * @module Protocol/Reverse/Debug/Function/DebugConfigurationsArgumentsOf
 */

import RequiredURIOf from "../../Documents/Function/RequiredURIOf.js";

import DebugHandleOf from "./DebugHandleOf.js";

/** Extracts `[handle, folderUri]` for `$provideDebugConfigurations`. */

export default (
	Payload: any,

	Method: string,
): { Handle: number; FolderUri: any } => {

	let HandleRaw: any;

	let FolderRaw: any;

	if (Array.isArray(Payload)) {
		HandleRaw = Payload[0];

		FolderRaw = Payload[1];
	} else if (Payload && typeof Payload === "object") {
		HandleRaw = Payload.configProviderHandle ?? Payload.handle;

		FolderRaw = Payload.folderUri ?? Payload.folder;
	}

	const Handle = DebugHandleOf(HandleRaw, Method);

	const FolderUri =
		FolderRaw === undefined || FolderRaw === null
			? undefined
			: RequiredURIOf(FolderRaw, Method);

	return { FolderUri, Handle };
};
