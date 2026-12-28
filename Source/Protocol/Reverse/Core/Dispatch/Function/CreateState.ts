/**
 * # Cocoon/Source/Protocol/Reverse/Core/Dispatch/Function/CreateState.ts: CreateState.
 *
 * @module Protocol/Reverse/Core/Dispatch/Function/CreateState
 */

import CreateEditorFlowState from "../../../../EditorFlow/State/Function/CreateEditorFlowState.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import NewQuickInputMirror from "../../../QuickInput/Function/NewQuickInputMirror.js";

import NewTaskMirror from "../../../Task/Function/NewTaskMirror.js";

import NewTerminalMirror from "../../../Terminal/State/Function/NewTerminalMirror.js";

import NewWebviewMirror from "../../../Webview/Function/NewWebviewMirror.js";

/** Creates the state used by the reverse dispatcher. */

export default (RPC: any, ExtHostContext: any): ReverseState => {

	return {
		Configuration: undefined,

		Documents: new Map<string, string[]>(),

		EditorFlow: CreateEditorFlowState(),

		ExtHostContext,

		PendingDispose: new Set<string>(),

		PendingVisibility: new Map<string, boolean>(),

		QuickInput: NewQuickInputMirror(),

		RPC,

		ResolvedViews: new Set<string>(),

		Tasks: NewTaskMirror(),

		Terminals: NewTerminalMirror(),

		Webviews: NewWebviewMirror(),

		Workspace: undefined,

		WorkspaceSeeded: false,
	};
};
