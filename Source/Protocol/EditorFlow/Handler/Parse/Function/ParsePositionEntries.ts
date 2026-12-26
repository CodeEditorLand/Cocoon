/**
 * # Cocoon/Source/Protocol/EditorFlow/Handler/Parse/Function/ParsePositionEntries.ts: ParsePositionEntries.
 *
 * @module Protocol/EditorFlow/Handler/Parse/Function/ParsePositionEntries
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

import EditorIDOf from "../../../Normalize/Editor/Function/EditorIDOf.js";

/** Parses `$acceptEditorPositionData` into `[id, position]` entries. */

const Fn = (
	Payload: any,

	Method: string,
): Array<[string, any]> => {

	let Raw = Payload;

	if (Array.isArray(Raw)) {
		if (Raw.length === 1) return Fn(Raw[0], Method);

		if (
			Raw.length === 2 &&
			(typeof Raw[0] === "string" || typeof Raw[0] === "number")
		) {
			return [[EditorIDOf(Raw[0], Method), Raw[1]]];
		}

		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:MissingEditorPosition:${Method}`,
		);
	}

	if (!Raw || typeof Raw !== "object") {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:MissingEditorPosition:${Method}`,
		);
	}

	if (Raw.data && typeof Raw.data === "object" && !Array.isArray(Raw.data)) {
		return Fn(Raw.data, Method);
	}

	const DirectID = Raw.id ?? Raw.editorId ?? Raw.editorID;

	if (DirectID !== undefined) {
		return [
			[
				EditorIDOf(DirectID, Method),

				Raw.position ??
					Raw.viewColumn ??
					Raw.editorPosition ??
					Raw.value,
			],
		];
	}

	const Entries: Array<[string, any]> = [];

	for (const Key of Object.keys(Raw)) {
		const Value = Raw[Key];

		if (typeof Value === "number") Entries.push([Key, Value]);
	}

	if (Entries.length === 0) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:MissingEditorPosition:${Method}`,
		);
	}

	return Entries;
};

export default Fn;
