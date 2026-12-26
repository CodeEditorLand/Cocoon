/**
 * # Cocoon/Source/Protocol/Reverse/Editor/Function/EditorMirrorOf.ts: EditorMirrorOf.
 *
 * @module Protocol/Reverse/Editor/Function/EditorMirrorOf
 */

import type ReverseEditorMirror from "../../Contract/Interface/ReverseEditorMirror.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import EditorMirrors from "../State/EditorMirrors.js";

/** Returns (creating on first use) the synthetic editor mirror for `State`. */

export default (State: ReverseState): ReverseEditorMirror => {

	let Mirror = EditorMirrors.get(State);

	if (!Mirror) {
		Mirror = {
			EditorUris: new Map<string, string>(),

			Editors: new Map<string, string>(),

			// Start high so a synthetic id cannot collide with ext-host editor
			// ids that survived a reconnect.
			NextEditorID: 1_000_000 + Math.floor(Math.random() * 1_000_000),

			Visible: new Set<string>(),
		};

		EditorMirrors.set(State, Mirror);
	}

	return Mirror;
};
