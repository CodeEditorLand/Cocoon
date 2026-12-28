/**
 * # Cocoon/Source/Protocol/EditorFlow/State/Function/EditorFlowStateOf.ts: EditorFlowStateOf.
 *
 * @module Protocol/EditorFlow/State/Function/EditorFlowStateOf
 */

import type ReverseState from "../../../Reverse/Contract/Interface/ReverseState.js";

import type EditorFlowState from "../../Contract/Interface/EditorFlowState.js";

import CreateEditorFlowState from "./CreateEditorFlowState.js";

import TrackLiveFlow from "./TrackLiveFlow.js";

/** Returns (creating on first use) the editor-flow state attached to `State`. */

export default (State: ReverseState): EditorFlowState => {

	const Host = State as any;

	if (Host.EditorFlow) {
		const Existing = Host.EditorFlow as EditorFlowState;

		TrackLiveFlow(Existing, State);

		return Existing;
	}

	const Created = CreateEditorFlowState();

	Host.EditorFlow = Created;

	TrackLiveFlow(Created, State);

	return Created;
};
