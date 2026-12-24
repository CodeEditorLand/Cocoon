/**
 * # Cocoon/Source/Protocol/Reverse/Debug/Function/DebugSessionDtoOf.ts: DebugSessionDtoOf.
 *
 * @module Protocol/Reverse/Debug/Function/DebugSessionDtoOf
 */

import { GrpcError, GrpcStatus } from "../../../Server.js";

import { NormalizeUri } from "../../../InitData.js";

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
		const Id = Raw.id ?? Raw.sessionId;

		const FolderRaw = Raw.folderUri ?? Raw.folder;

		const FolderUri =
			FolderRaw === undefined || FolderRaw === null
				? undefined
				: NormalizeUri(FolderRaw);

		const WithFolder =
			FolderUri &&
			typeof FolderUri === "object" &&
			typeof FolderUri.scheme === "string"
				? { ...Raw, folderUri: FolderUri }
				: Raw;

		if (typeof Id === "string" && Id.length > 0) {
			return { ...WithFolder, id: Id };
		}

		if (typeof Id === "number" && Number.isFinite(Id)) {
			return { ...WithFolder, id: String(Id) };
		}
	}

	throw new GrpcError(
		GrpcStatus.InvalidArgument,

		`Cocoon:Reverse:MissingSessionId:${Method}`,
	);
};
