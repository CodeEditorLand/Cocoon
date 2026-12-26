/**
 * # Cocoon/Source/Protocol/EditorFlow/Handler/Parse/Function/ParsePropertiesPayload.ts: ParsePropertiesPayload.
 *
 * @module Protocol/EditorFlow/Handler/Parse/Function/ParsePropertiesPayload
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

import EditorIDOf from "../../../Normalize/Editor/Function/EditorIDOf.js";

/** Parses `$acceptEditorPropertiesChanged` arguments. */

export default (
	Payload: any,

	Method: string,
): { ID: string; Props: any } => {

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
				ID: EditorIDOf(Raw[0], Method),

				Props:
					Raw[1] &&
					typeof Raw[1] === "object" &&
					!Array.isArray(Raw[1])

						? Raw[1]
						: {},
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

	const Props = Raw.props ?? Raw.properties ?? Raw.data ?? Raw;

	return {
		ID,

		Props:
			Props && typeof Props === "object" && !Array.isArray(Props)

				? Props
				: {},
	};
};
