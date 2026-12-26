/**
 * # Cocoon/Source/Protocol/Reverse/Debug/Function/DebugSessionDTOOf.ts: DebugSessionDTOOf.
 *
 * @module Protocol/Reverse/Debug/Function/DebugSessionDTOOf
 */

import { gRPCError, gRPCStatus } from "../../../Server.js";

import { NormalizeURI } from "../../../InitData.js";

import UnwrapValue from "../../Core/Identity/Function/UnwrapValue.js";

/**
 * Normalizes one debug-session DTO
 * (`{ id, type, name, folderUri, configuration }`). `folderUri` is revived
 * by the ext host through `URI.revive`, so a string or legacy URI record is
 * converted to URI components here.
 */

export default (Payload: any, Method: string): any => {

	const Raw = UnwrapValue(Payload);

	if (typeof Raw === "string" && Raw.length > 0) return Raw;

	if (Raw && typeof Raw === "object" && !Array.isArray(Raw)) {
		const ID = Raw.id ?? Raw.sessionId;

		const FolderRaw = Raw.folderUri ?? Raw.folder;

		const FolderUri =
			FolderRaw === undefined || FolderRaw === null
				? undefined
				: NormalizeURI(FolderRaw);

		const WithFolder =
			FolderUri &&
			typeof FolderUri === "object" &&
			typeof FolderUri.scheme === "string"
				? { ...Raw, folderUri: FolderUri }

				: Raw;

		if (typeof ID === "string" && ID.length > 0) {
			return { ...WithFolder, id: ID };
		}

		if (typeof ID === "number" && Number.isFinite(ID)) {
			return { ...WithFolder, id: String(ID) };
		}
	}

	throw new gRPCError(
		gRPCStatus.InvalidArgument,

		`Cocoon:Reverse:MissingSessionId:${Method}`,
	);
};
