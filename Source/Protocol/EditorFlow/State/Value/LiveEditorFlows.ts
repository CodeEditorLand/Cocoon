/**
 * # Cocoon/Source/Protocol/EditorFlow/State/Value/LiveEditorFlows.ts: LiveEditorFlows.
 *
 * @module Protocol/EditorFlow/State/Value/LiveEditorFlows
 */

import type ReverseState from "../../../Reverse/Contract/Interface/ReverseState.js";

import type EditorFlowState from "../../Contract/Interface/EditorFlowState.js";

/**
 * Live editor-flow states (most recently registered last) and their reverse
 * states, used by `ResolveEditorIDForURI` to map a URI to the ext-host editor
 * id announced through `$acceptDocumentsAndEditorsDelta`.
 */

const LiveEditorFlows = new Map<EditorFlowState, ReverseState>();

export default LiveEditorFlows;
