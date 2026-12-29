/**
 * # Cocoon/Source/Protocol/Reverse/Editor/State/EditorMirrors.ts: EditorMirrors.
 *
 * @module Protocol/Reverse/Editor/State/EditorMirrors
 */

import type ReverseEditorMirror from "../../Contract/Interface/ReverseEditorMirror.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

const EditorMirrors = new WeakMap<ReverseState, ReverseEditorMirror>();

export default EditorMirrors;
