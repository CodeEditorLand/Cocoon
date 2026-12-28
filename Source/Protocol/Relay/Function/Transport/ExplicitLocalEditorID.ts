/**
 * # Cocoon/Source/Protocol/Relay/Function/Transport/ExplicitLocalEditorID.ts: extracts an already-local ext-host editor id from Mountain's reply.
 *
 * @module Protocol/Relay/Function/Transport/ExplicitLocalEditorID
 */

/**
 * Extracts an already-local ext-host editor id from Mountain's reply. Only
 * `land-editor-<n>` ids (the ids `Protocol/EditorFlow` assigns) are accepted;
 * Sky/Mountain tab ids use a different shape and would make the ext host throw
 * "another editor opened in the meantime".
 */
export default (Value: unknown): string | undefined => {

	const Candidate =
		Value && typeof Value === "object"
			? (Value as Record<string, unknown>)["editorId"]
			: Value;

	if (typeof Candidate === "string" && Candidate.startsWith("land-editor-")) {
		return Candidate;
	}

	return undefined;
};
