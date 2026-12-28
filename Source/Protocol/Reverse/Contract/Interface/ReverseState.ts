/**
 * # Cocoon/Source/Protocol/Reverse/Contract/Interface/ReverseState.ts: ReverseState.
 *
 * @module Protocol/Reverse/Contract/Interface/ReverseState
 */

import CreateEditorFlowState from "../../../EditorFlow/State/Function/CreateEditorFlowState.js";

import type ReverseQuickInputMirror from "./ReverseQuickInputMirror.js";

import type ReverseTaskMirror from "./ReverseTaskMirror.js";

import type ReverseTerminalMirror from "./ReverseTerminalMirror.js";

import type ReverseWebviewMirror from "./ReverseWebviewMirror.js";

/** Per-dispatcher reverse state (views, documents, editors/tabs, terminals, tasks, webviews, quick input). */

export default interface ReverseState {

	readonly RPC: any;

	readonly ExtHostContext: any;

	/** Handles whose `$resolveWebviewView` call has succeeded. */
	readonly ResolvedViews: Set<string>;

	/** Visibility notifications that arrived before the view resolved. */
	readonly PendingVisibility: Map<string, boolean>;

	/** Dispose notifications that arrived before the view resolved. */
	readonly PendingDispose: Set<string>;

	/** Per-dispatcher terminal mirror (ids, lifecycle phases, profiles). */
	readonly Terminals: ReverseTerminalMirror;

	/** Per-dispatcher task mirror (providers, fetched tasks, executions). */
	readonly Tasks: ReverseTaskMirror;

	/** Per-dispatcher webview mirror (panels, views and their state). */
	readonly Webviews: ReverseWebviewMirror;

	/** Per-dispatcher quick-input mirror (sessions and resolved requests). */
	readonly QuickInput: ReverseQuickInputMirror;

	/** Per-dispatcher editor/tab mirror (`Protocol/EditorFlow`). */
	readonly EditorFlow: ReturnType<typeof CreateEditorFlowState>;

	/** Mirrored document lines per URI (for full-content `$acceptModelChanged`). */
	readonly Documents: Map<string, string[]>;

	/** Last configuration accepted by the ext host (or `undefined`). */
	Configuration: any;

	/** Cached vanilla `IWorkspaceData` (`null` when there is no workspace). */
	Workspace: any;

	/** Whether `Workspace` was seeded from the init-data file. */
	WorkspaceSeeded: boolean;
}
