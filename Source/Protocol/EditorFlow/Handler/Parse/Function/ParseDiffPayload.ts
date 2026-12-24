/**
 * # Cocoon/Source/Protocol/EditorFlow/Handler/Parse/Function/ParseDiffPayload.ts: ParseDiffPayload.
 *
 * @module Protocol/EditorFlow/Handler/Parse/Function/ParseDiffPayload
 */

import { GrpcError, GrpcStatus } from "../../../../Server.js";

import EditorIdOf from "../../../Normalize/Editor/Function/EditorIdOf.js";

/** Parses `$acceptEditorDiffInformation` arguments. */

export default (
	Payload: any,

	Method: string,): { Id: string; Diff: any } => {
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

				Id: EditorIdOf(Raw[0], Method),
			};
		}
	}

	if (!Raw || typeof Raw !== "object" || Array.isArray(Raw)) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingEditorId:${Method}`,
		);
	}

	const Id = EditorIdOf(Raw.id ?? Raw.editorId ?? Raw.editorID, Method);

	const HasDiff =
		Object.prototype.hasOwnProperty.call(Raw, "diffInformation") ||
		Object.prototype.hasOwnProperty.call(Raw, "diffInfo") ||
		Object.prototype.hasOwnProperty.call(Raw, "diff");

	const Diff = HasDiff
		? (Raw.diffInformation ?? Raw.diffInfo ?? Raw.diff)
		: Raw.data;

	return { Diff, Id };
};
