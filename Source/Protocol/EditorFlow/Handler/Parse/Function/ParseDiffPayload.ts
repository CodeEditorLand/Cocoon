/**
 * # Cocoon/Source/Protocol/EditorFlow/Handler/Parse/Function/ParseDiffPayload.ts: ParseDiffPayload.
 *
 * @module Protocol/EditorFlow/Handler/Parse/Function/ParseDiffPayload
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

import EditorIDOf from "../../../Normalize/Editor/Function/EditorIDOf.js";

/** Parses `$acceptEditorDiffInformation` arguments. */

export default (
	Payload: any,

	Method: string,
): { ID: string; Diff: any } => {

	let Raw = Payload;

	if (Array.isArray(Raw)) {
		if (
			Raw.length === 1 &&
			Raw[0] &&
			typeof Raw[0] === "object" &&
			!Array.isArray(Raw[0])
		) {
			Raw = Raw[0];
		} else {
			return {
				Diff: Raw.length >= 2 ? Raw[1] : undefined,

				ID: EditorIDOf(Raw[0], Method),
			};
		}
	}

	if (!Raw || typeof Raw !== "object" || Array.isArray(Raw)) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:MissingEditorId:${Method}`,
		);
	}

	const ID = EditorIDOf(Raw.id ?? Raw.editorId ?? Raw.editorID, Method);

	const Diff =
		Object.prototype.hasOwnProperty.call(Raw, "diffInformation") ||
		Object.prototype.hasOwnProperty.call(Raw, "diffInfo") ||
		Object.prototype.hasOwnProperty.call(Raw, "diff")

			? (Raw.diffInformation ?? Raw.diffInfo ?? Raw.diff)

			: Raw.data;

	return { Diff, ID };
};
