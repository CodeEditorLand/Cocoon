/**
 * # Cocoon/Source/Protocol/EditorFlow/State/Function/TrackLiveFlow.ts: TrackLiveFlow.
 *
 * @module Protocol/EditorFlow/State/Function/TrackLiveFlow
 */

import type ReverseState from "../../../Reverse/Contract/Interface/ReverseState.js";

import type EditorFlowState from "../../Contract/Interface/EditorFlowState.js";

import LiveEditorFlows from "../Value/LiveEditorFlows.js";

/** Records one live flow so URI lookups can reach its editors. */

export default (Flow: EditorFlowState, State: ReverseState): void => {

	if (!LiveEditorFlows.Contains(Flow)) LiveEditorFlows.Insert(Flow, State);
};
