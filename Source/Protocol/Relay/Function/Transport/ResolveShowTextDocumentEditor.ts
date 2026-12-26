/**
 * # Cocoon/Source/Protocol/Relay/Function/Transport/ResolveShowTextDocumentEditor.ts: turns Mountain's `showTextDocument` reply into the ext-host editor id.
 *
 * @module Protocol/Relay/Function/Transport/ResolveShowTextDocumentEditor
 */

import State from "../../Value/State.js";

import ExplicitLocalEditorID from "./ExplicitLocalEditorID.js";

/**
 * Turns Mountain's `showTextDocument` reply into the editor id the ext host's
 * `ExtHostEditors.showTextDocument` looks up. Mountain/Sky know the opened
 * document URI; the ext-host editor id is assigned by `Protocol/EditorFlow`, so
 * the registered resolver waits for (or attaches) the mirrored editor for that
 * URI. State machine: `OpenRequested` (Mountain opened) -> `EditorShown` (URI
 * reply) -> `EditorIDReturned` (local editor id).
 */
export default async (
	Arguments: any[],

	Value: unknown,
): Promise<string | undefined> => {

	if (Value === null || Value === undefined) return undefined;

	if (Value === false) return undefined;

	if (typeof Value === "object") {
		const Record = Value as Record<string, unknown>;

		if (Record["success"] === false) return undefined;

		if (typeof Record["error"] === "string" && Record["error"].length > 0) {
			return undefined;
		}
	}

	const Options =
		Arguments[1] && typeof Arguments[1] === "object" ? Arguments[1] : {};

	if (State.ShowTextDocumentResolver) {
		try {
			const EditorID = await State.ShowTextDocumentResolver(
				Arguments[0],

				typeof Options.position === "number" && Options.position >= 0
					? Options.position
					: 0,

				4000,
			);

			if (EditorID !== undefined) return EditorID;
		} catch {
			/* fall through to an explicit local id */
		}
	}

	return ExplicitLocalEditorID(Value);
};
