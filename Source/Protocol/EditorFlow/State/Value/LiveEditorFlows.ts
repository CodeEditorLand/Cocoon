/**
 * # Cocoon/Source/Protocol/EditorFlow/State/Value/LiveEditorFlows.ts: LiveEditorFlows.
 *
 * @module Protocol/EditorFlow/State/Value/LiveEditorFlows
 */

import { CreateSessionScope } from "@codeeditorland/common/Target/Function/SessionScope.js";

import type ReverseState from "../../../Reverse/Contract/Interface/ReverseState.js";

import type EditorFlowState from "../../Contract/Interface/EditorFlowState.js";

/**
 * Live editor-flow states (most recently registered last) and their reverse
 * states, used by `ResolveEditorIDForURI` to map a URI to the ext-host editor
 * id announced through `$acceptDocumentsAndEditorsDelta`.
 *
 * Session-scoped: `ResetRelayState` clears every mapping when the extension
 * host detaches, restarts or starts a new protocol session, so a dead
 * editor-flow state and its reverse state cannot resolve a URI for the next
 * session.
 */

const LiveEditorFlows = CreateSessionScope<EditorFlowState, ReverseState>();

export default LiveEditorFlows;
