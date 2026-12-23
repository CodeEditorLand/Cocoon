/**
 * # Cocoon/Test/Protocol/ReverseAudit.test.ts: static reverse bridge audit.
 *
 * @module Test/Protocol/ReverseAudit
 *
 * ## Contract
 *
 * - `collects reverse tables, workbench callers and Mountain senders`: imports
 *   `ReverseNotifications` / `ReverseRequests` for their live keys and proxy
 *   targets (including dynamic families), scans the compiled Rest workbench
 *   `mainThread*.js` callers for `_proxy.$<method>` / `proxy.$<method>` /
 *   `this._actual.$<method>` calls, and scans Mountain's Rust source for
 *   `SendNotificationToSideCar` /
 *   `SendRequestToSideCar` / Vine `SendRequest`/`SendNotification` calls,
 *   `ProxyCocoon`, the `SendCocoonNotification` / `SendDocumentMetadata`
 *   helpers, the language-feature `Forward::Request_Method` /
 *   `Hierarchy::Request` literals, the `FallbackMethod` table, Bridge's `fs.*`
 *   routes and the `$treeView:*` literals.
 * - `classifies every evidence method`: each reverse key, compiled workbench
 *   caller and Mountain sender is `Mapped`, `LegacyAlias` or
 *   `Allowlisted(reason)`; an unclassified method fails the audit with the
 *   method and its source. Reverse keys are legacy aliases when listed in
 *   `LegacyAliasGroups`, otherwise mapped. Workbench callers are mapped when a
 *   reverse route targets the method, otherwise the method must be listed in
 *   `WorkbenchOnlyCallbacks` for that exact file, or listed for that exact
 *   file in `WorkbenchOnlyFileMethods`, or the calling `mainThread*.js` file
 *   must have an explicit workbench-only reason (`WorkbenchOnlyReasons`,
 *   intentionally empty: every remaining family is narrowed per method).
 *   Mountain senders
 *   are mapped/legacy when they are reverse keys, otherwise they must be in
 *   `IntentionalUnmappedSenders` or match a `TierChannelPrefixes` channel.
 * - `audit tables stay aligned with Reverse.ts`: every legacy-alias entry must
 *   exist in the reverse tables, every function-valued route `Proxy` must be
 *   one of the two webview selectors, and every dynamic sender file must be
 *   listed in `DynamicSenderReasons`.
 * - `wave-7 callers stay classified`: `mainThreadMcp.js` is fully mapped, and
 *   the auth/MCP, notebook, chat and language-model reverse helpers are listed
 *   as dynamic senders.
 * - `wave-11 extension test-runner, window-state, inset and tab routes stay
 *   classified`: the compiled `ExtensionHostProxy` (`this._actual.$*`) calls in
 *   `mainThreadExtensionService.js` are scanned: `$extensionTestsExecute`,
 *   `$test_latency`, `$test_up` and `$test_down` are mapped request routes;
 *   `$onDidChangeWindowFocus` / `$onDidChangeWindowActive` are mapped
 *   notification routes; the `ExtHostEditorInsets$*` / `editorInsets.*`
 *   callbacks and the bare `$acceptTabOperation` / `$acceptTabGroupUpdate` /
 *   `$acceptEditorTabModel` aliases are mapped notification routes;
 *   `$resolveAuthority`, `$getCanonicalURI`, `$startExtensionHost`,
 *   `$setRemoteEnvironment` and `$updateRemoteConnectionData` stay
 *   workbench-only callbacks with explicit reasons. The live tables hold 684
 *   distinct reverse keys.
 * - `wave-10 callbacks stay classified`: the per-method
 *   `WorkbenchOnlyCallbacks` entries are live (the method is still called and
 *   still unmapped), and every `WorkbenchOnlyReasons` file still has an
 *   unmapped caller. Stale file reasons for fully mapped callers
 *   (Power/Logger/SCM/Testing/Comments/Notebook/LanguageFeatures/Output/
 *   StatusBar/Webviews/Task/Share, and the other files whose callers all now
 *   have reverse routes) are gone; `mainThreadWorkspace.js` and
 *   `mainThreadCommentThreadsView.js` are narrowed to exact methods (the
 *   window and editor-tab callers are now mapped by wave-11 routes).
 * - `wave-12 per-method tightening`: the 15 remaining file-scoped intentional
 *   families (BrowserTunnelProxy, ChatAgents2, ChatArtifactIntegrations,
 *   ChatCodeMapper, ChatContext, ChatDebug, ChatOutputRenderer, ChatSessions,
 *   Commands, DebugService, Interactive, ManagedSockets, MeteredConnection,
 *   Speech, Timeline) are narrowed in `WorkbenchOnlyFileMethods`: each entry
 *   pins the exact compiled file and the exact still-unmapped methods. Every
 *   listed method is live (called by that file and still unmapped), and a new
 *   unmapped method in one of those files fails until it is mapped or listed.
 *   `WorkbenchOnlyReasons` holds no entries; the allowlist is pinned at 15
 *   files and 77 methods.
 * - `wave-14 routing and reply fixes add no route keys`: the live tables still
 *   hold 684 distinct reverse keys and the allowlist stays at 15 files / 77
 *   methods; the `WindowUI`/Sky `env.openExternal` routing, `showTextDocument`
 *   round-trip, numeric message-action handles and debug breakpoint removal
 *   reuse existing routes.
 * - `wave-15 notebook ModelChange revival adds no route keys`: the live tables
 *   still hold 684 distinct reverse keys and the allowlist stays at 15 files /
 *   77 methods; the `ExtHostNotebookDocuments$acceptModelChanged` override
 *   reuses the existing route key and `MainThreadNotebooks.rs` stays a
 *   dynamic sender.
 * - `MUST` stay deterministic and static: reads the checked-in compiled Rest
 *   output and Rust source with `fs`; it does not build, run a server, issue
 *   RPC or execute an extension host. The reverse tables are imported only for
 *   their keys and proxy targets.
 *
 * ## Limits
 *
 * - The Rust scan is a comment-stripping, balanced-parenthesis extractor, not
 *   a Rust parser. A method name produced through a non-literal expression is
 *   recorded as a dynamic sender and its file must be allowlisted in
 *   `DynamicSenderReasons`; the concrete methods of the listed helpers are
 *   extracted from their call sites.
 * - The workbench scan covers the proxy spellings used by the compiled Rest
 *   `mainThread*.js` files (`_proxy.$...`, `proxy.$...` and `this._actual.$...`
 *   in `ExtensionHostProxy`); a future different proxy binding would not be
 *   seen.
 * - `WorkbenchOnlyReasons` is the legacy file-scoped allowlist and is empty;
 *   `WorkbenchOnlyCallbacks` (method -> exact files) and
 *   `WorkbenchOnlyFileMethods` (exact file -> exact methods) narrow every
 *   remaining family to per-method entries. Adding an unmapped caller in a
 *   new file, or a new unmapped method in a listed file, fails until the
 *   method is mapped or added to one of the two per-method tables.
 * - Allowlisted entries are intentional divergence (legacy names without a
 *   vanilla ext-host method, Wind Node-tier channels, workbench-only
 *   callbacks, raw `extensionHostMessage` frames). A real Mountain sender gap
 *   must be mapped in Reverse.ts or reported, not added to the allowlist.
 */

import fs from "node:fs";

import path from "node:path";

import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import {
	ReverseNotifications,
	ReverseRequests,
} from "../../Source/Protocol/Reverse.js";

const Here = path.dirname(fileURLToPath(import.meta.url));

const Cocoon = path.resolve(Here, "../..");

const Workspace = path.resolve(Cocoon, "../..");

const RestApi = path.join(
	Workspace,

	"Element/Rest/Target/Microsoft/VSCode/out/vs/workbench/api",
);

const MountainSource = path.join(
	Workspace,

	"Element/Mountain/Configuration/Source",
);

const MainThreadDirs = [
	path.join(RestApi, "browser"),

	path.join(RestApi, "common"),
];

/** Shape of one imported reverse route (only the audited fields). */
interface AuditedRoute {

	readonly Kind?: string;

	readonly Proxy?: unknown;
}

/** One `mainThread*.js` call of an ext-host proxy method. */
interface CallerEvidence {

	readonly Files: string[];

	readonly Method: string;
}

/** One Rust send call whose method expression is not a static literal. */
interface DynamicSender {

	readonly Expression: string;

	readonly File: string;
}

/** One parsed Rust call. */
interface RustCall {

	readonly Args: string[];

	readonly Index: number;

	readonly Name: string;
}

/** One method resolved from a Rust expression. */
interface ResolvedMethod {

	readonly Kind: "Dynamic" | "Method";

	readonly Value: string;
}

/**
 * Reverse keys that are Mountain/Sky legacy spellings rather than the
 * canonical vanilla wire name. Every entry must exist in the reverse tables.
 */
const LegacyAliasGroups: ReadonlyArray<{
	readonly Methods: readonly string[];

	readonly Reason: string;
}> = [
	{
		Methods: [
			"configuration.changed",

			"configuration.change",

			"$deltaWorkSpaceFolders",
		],

		Reason:
			"Mountain legacy configuration/workspace wire names; canonical vanilla routes are $acceptConfigurationChanged/$initializeConfiguration/$acceptWorkspaceData",
	},

	{
		Methods: [
			"$acceptModelAdded",

			"$acceptModelRemoved",

			"$acceptModelSaved",

			"$acceptVisibleEditorsChanged",

			"$acceptTabsChanged",

			"$acceptVisibleRangesChanged",

			"$acceptTextEditorOptionsChanged",

			"$acceptTextEditorDiffInformationChanged",

			"$acceptTextEditorViewColumnChanged",

			"$acceptEditorVisibleRangesChanged",

			"window.didChangeTextEditorSelection",

			"window.didChangeActiveTextEditor",
		],

		Reason:
			"Mountain/Sky legacy editor-event spellings; canonical vanilla names are ExtHostDocumentsAndEditors$acceptDocumentsAndEditorsDelta, ExtHostEditors$acceptEditorPropertiesChanged/$acceptEditorPositionData/$acceptEditorDiffInformation and ExtHostEditorTabs$acceptEditorTabModel",
	},

	{
		Methods: ["$fileWatcher:event", "$acceptDiagnosticsChanged"],

		Reason:
			"Mountain legacy file-watcher/diagnostics wire names; canonical vanilla names are $onFileEvent and $acceptMarkersChange",
	},

	{
		Methods: [
			"$acceptDidCreateFiles",

			"$acceptDidDeleteFiles",

			"$acceptDidRenameFiles",
		],

		Reason:
			"Mountain legacy file-operation wire names; they map to ExtHostFileSystemEventService.$onDidRunFileOperation",
	},

	{
		Methods: [
			"$treeView:selectionChanged",

			"$treeView:collapseElement",

			"$treeView:expandElement",

			"$treeView:visibilityChanged",

			"$provideTreeChildren",

			"ExtHostTreeView$getChildren",

			"ExtHostTreeView$getTreeItem",
		],

		Reason:
			"Mountain/Sky legacy tree wire names; canonical vanilla names are ExtHostTreeViews.$setSelectionAndFocus/$setExpanded/$setVisible/$getChildren/$resolve",
	},

	{
		Methods: [
			"$onDidChangeBreakpoints",

			"ExtHostDebug$onDidChangeActiveDebugSession",

			"ExtHostDebug$onDidReceiveDebugSessionCustomEvent",

			"ExtHostDebug$onDidStartDebugSession",

			"ExtHostDebug$onDidTerminateDebugSession",

			"ExtHostDebug$sendDAMessage",

			"ExtHostDebug$sendDAPRequest",

			"ExtHostDebug$createDebugAdapterDescriptor",

			"ExtHostDebug$provideDebugConfigurations",

			"ExtHostDebug$resolveDebugConfiguration",

			"ExtHostDebug$resolveDebugConfigurationWithSubstitutedVariables",

			"ExtHostDebug$startDASession",

			"ExtHostDebug$stopDASession",

			"ExtHostDebug$substituteVariables",
		],

		Reason:
			"Mountain legacy debug wire names; canonical vanilla names are ExtHostDebugService.$acceptBreakpointsDelta/$acceptDebugSessionStarted/$acceptDebugSessionTerminated/$resolveDebugConfiguration/$provideDebugAdapter/$startDASession/$stopDASession/$sendDAMessage",
	},

	{
		Methods: [
			"ExtHostTask$OnDidEndTask",

			"ExtHostTask$onDidEndTask",

			"ExtHostTask$onDidEndTaskProcess",

			"ExtHostTask$onDidStartTask",

			"ExtHostTask$onDidStartTaskProcess",

			"ExtHostTask$onWillStartTask",

			"ExtHostTask$executeTask",

			"ExtHostTask$fetchTasks",

			"ExtHostTask$getTaskExecution",

			"ExtHostTask$provideTasks",

			"ExtHostTask$terminateTask",

			"ExtHostTaskService$OnDidEndTask",

			"ExtHostTaskService$onDidEndTask",

			"ExtHostTaskService$onDidEndTaskProcess",

			"ExtHostTaskService$onDidStartTask",

			"ExtHostTaskService$onDidStartTaskProcess",

			"ExtHostTaskService$onWillStartTask",

			"ExtHostTaskService$executeTask",

			"ExtHostTaskService$fetchTasks",

			"ExtHostTaskService$getTaskExecution",

			"ExtHostTaskService$terminateTask",
		],

		Reason:
			"Mountain legacy task reverse names; canonical vanilla ExtHostTask methods are $provideTasks/$onWillStartTask/$onDidStartTask/$onDidStartTaskProcess/$onDidEndTaskProcess/$OnDidEndTask, with the task-flow adapters for fetch/execute/terminate",
	},

	{
		Methods: [
			"ExtHostSCM$provideHistoryItemChanges",

			"ExtHostSCM$provideHistoryItemRefs",

			"ExtHostSCM$provideOriginalResource",

			"ExtHostSCM$provideSecondaryOriginalResource",

			"ExtHostSCM$resolveHistoryItem",

			"ExtHostSCM$resolveHistoryItemChangeRangeChatContext",

			"ExtHostSCM$resolveHistoryItemChatContext",

			"ExtHostSCM$resolveHistoryItemRefsCommonAncestor",
		],

		Reason:
			"Mountain/vanilla legacy SCM reverse aliases; canonical wire names are the scm.* history/artifact/validation routes and ExtHostSCM$provideOriginalResource",
	},

	{
		Methods: [
			"ExtHostCustomEditors$onSaveCustomDocument",

			"ExtHostWebviewPanels$deserializeWebviewPanel",
		],

		Reason:
			"Mountain legacy custom-editor/webview-panel payload names; canonical vanilla names are ExtHostCustomEditors.$onSave and webview.deserialize / ExtHostWebviewPanels$deserializeWebviewPanel",
	},

	{
		Methods: [
			"ExtHostTesting$runTests",

			"ExtHostAuthentication$getAccounts",

			"ExtHostAuthentication$getSession",

			"ExtHostStatusBar$ProvideStatusbarTooltip",

			"ExtHostCommands$ExecuteContributedCommand",

			"ExtHostDocumentContentProviders$provideTextDocumentContent",
		],

		Reason:
			"Mountain legacy/custom reverse spellings mapped to vanilla ExtHostTesting/ExtHostAuthentication/ExtHostStatusBar/ExtHostCommands/ExtHostDocumentContentProviders methods",
	},

	{
		Methods: [
			"$acceptTerminalProcessExit",

			"$acceptTerminalCwdChange",

			"$acceptTerminalShellExecutionStart",

			"$acceptTerminalShellExecutionEnd",

			"$acceptTerminalShellIntegrationActivated",

			"$acceptTerminalStateChanged",

			"$acceptExecutedTerminalCommand",
		],

		Reason:
			"Mountain legacy terminal wire names; canonical vanilla names are ExtHostTerminalService.$acceptTerminalClosed/$acceptDidExecuteCommand and ExtHostTerminalShellIntegration.$cwdChange/$shellExecutionStart/$shellExecutionEnd/$shellIntegrationChange",
	},

	{
		Methods: ["$prepareCallHierarchyItems", "$prepareTypeHierarchyItems"],

		Reason:
			"Mountain legacy hierarchy item spellings; canonical names are $prepareCallHierarchy / $prepareTypeHierarchy",
	},

	{
		Methods: [
			"notebook.dataToNotebook",

			"notebook.notebookToData",

			"notebook.provideNotebookCellStatusBarItems",

			"notebook.releaseNotebookCellStatusBarItems",
		],

		Reason:
			"Sky/legacy notebook serializer and status-bar wire names; canonical names are ExtHostNotebook$dataToNotebook / $notebookToData / $provideNotebookCellStatusBarItems / $releaseNotebookCellStatusBarItems",
	},

	{
		Methods: ["$onDidReceiveMessage"],

		Reason:
			"Mountain legacy webview message wire name; the canonical vanilla ExtHostWebviews method is $onMessage",
	},
];

/** Flattens the legacy-alias groups into method -> reason. */
function BuildLegacyAliasReasons(): Map<string, string> {

	const Reasons = new Map<string, string>();

	for (const Group of LegacyAliasGroups) {
		for (const Method of Group.Methods) {
			if (Reasons.has(Method)) {
				throw new Error(`duplicate legacy alias entry: ${Method}`);
			}

			Reasons.set(Method, Group.Reason);
		}
	}

	return Reasons;
}

const LegacyAliasReasons = BuildLegacyAliasReasons();

/**
 * Mountain senders intentionally not mapped by Reverse.ts. These are
 * divergence witnesses, not a place for real gaps.
 */
const IntentionalUnmappedSenders: Readonly<Record<string, string>> = {
	$acceptCommandExecuted:
		"Mountain legacy command-executed shim; this ext host has no executed-command event on ExtHostCommands (Reverse Limits)",

	ExtHostWebviewPanels$serializeAllWebviewPanels:
		"Mountain legacy webview-panel serializer probe; no ext-host serialize method exists (Reverse Limits)",

	extensionHostMessage:
		"raw ext-host frame forwarded by Main.ts before the reverse dispatcher; not a reverse route (Reverse Limits)",
};

/** Wind Node-tier channel families that stay outside the reverse dispatcher. */
const TierChannelPrefixes: ReadonlyArray<readonly [string, string]> = [
	[
		"commands:",

		"Wind Node-tier command channel family; handled by the Wind/Node tier (Reverse Limits)",
	],

	[
		"localPty:",

		"native PTY channel family handled by Mountain TerminalProvider; extension PTYs use the $acceptProcess* reverse routes (Reverse Limits)",
	],

	[
		"scm:",

		"Wind Node-tier SCM channel family; handled by Wind/Track (Reverse Limits)",
	],

	[
		"debug:",

		"Wind Node-tier debug channel family; handled by Wind/Track (Reverse Limits)",
	],

	[
		"tasks:",

		"Wind Node-tier tasks channel family; handled by Wind/Track (Reverse Limits)",
	],

	[
		"auth:",

		"Wind Node-tier auth channel family; handled by Wind/Track (Reverse Limits)",
	],
];

/**
 * Reverse routes whose `Proxy` is a payload selector rather than a fixed
 * string. The selector's possible targets are listed here so the audit can
 * classify compiled workbench callers without invoking the selector.
 */
const DynamicProxyTargets: Readonly<Record<string, readonly string[]>> = {
	"webview.dispose": ["$disposeWebviewView", "$onDidDisposeWebviewPanel"],

	"webview.viewState": [
		"$onDidChangeWebviewViewVisibility",

		"$onDidChangeWebviewPanelViewStates",
	],
};

/**
 * Why unmapped compiled `mainThread*.js` callers are workbench-only and need
 * no Mountain reverse route. Keyed by compiled file basename.
 */
const WorkbenchOnlyReasons: Readonly<Record<string, string>> = {};

/**
 * Unmapped compiled `mainThread*.js` callbacks narrowed per method: keyed by
 * compiled file basename, listing the exact workbench-only methods still
 * unmapped in that file. Wave 12 replaced the former file-scoped reasons with
 * these entries; a new unmapped method in the same file fails until it is
 * mapped in Reverse.ts or added here.
 */
const WorkbenchOnlyFileMethods: Readonly<
	Record<string, { readonly Methods: readonly string[]; readonly Reason: string }>
> = {
	"mainThreadBrowserTunnelProxy.js": {
		Methods: ["$acquireNetworkProxy", "$releaseNetworkProxy"],

		Reason:
			"Browser tunnel-proxy workbench-only callback; no Mountain reverse sender",
	},

	"mainThreadChatAgents2.js": {
		Methods: [
			"$acceptAction",

			"$acceptActiveChatSession",

			"$acceptFeedback",

			"$detectChatParticipant",

			"$handleQuestionCarouselAnswer",

			"$invokeAgent",

			"$invokeCompletionProvider",

			"$provideChatSessionCustomizations",

			"$provideChatSummary",

			"$provideChatTitle",

			"$provideFollowups",

			"$provideSourceFolders",

			"$releaseSession",

			"$setRequestTools",

			"$setYieldRequested",
		],

		Reason:
			"Chat/agent workbench-only callback; no Mountain reverse sender",
	},

	"mainThreadChatArtifactIntegrations.js": {
		Methods: [
			"$acquireDetails",

			"$activateAutomation",

			"$createIntegration",

			"$disposeAutomation",

			"$disposeDetails",

			"$disposeIntegration",

			"$loadMoreDetails",

			"$match",

			"$onDidChangeAutomation",

			"$prepareAction",

			"$providePrompt",

			"$reconcileAction",

			"$runAction",

			"$runItemAction",

			"$signIn",
		],

		Reason:
			"Chat artifact-integration workbench-only callback; no Mountain reverse sender",
	},

	"mainThreadChatCodeMapper.js": {
		Methods: ["$mapCode"],

		Reason:
			"Chat code-mapper workbench-only callback; mapped edits use ExtHostCodeMapper.$mapCode, not a reverse route",
	},

	"mainThreadChatContext.js": {
		Methods: [
			"$executeChatContextItemCommand",

			"$provideExplicitChatContext",

			"$provideResourceChatContext",

			"$provideWorkspaceChatContext",

			"$resolveExplicitChatContext",

			"$resolveResourceChatContext",
		],

		Reason:
			"Chat context workbench-only callback; no Mountain reverse sender",
	},

	"mainThreadChatDebug.js": {
		Methods: [
			"$exportChatDebugLog",

			"$getAvailableDebugSessionResources",

			"$importChatDebugLog",

			"$onCoreDebugEvent",

			"$provideChatDebugLog",

			"$resolveChatDebugLogEvent",
		],

		Reason:
			"Chat debug workbench-only callback; no Mountain reverse sender",
	},

	"mainThreadChatOutputRenderer.js": {
		Methods: ["$renderChatOutput"],

		Reason:
			"Chat output-renderer workbench-only callback; no Mountain reverse sender",
	},

	"mainThreadChatSessions.js": {
		Methods: [
			"$disposeChatSessionContent",

			"$forkChatSession",

			"$interruptChatSessionActiveResponse",

			"$invokeChatSessionRequestHandler",

			"$newChatSessionItem",

			"$onDidChangeChatSessionItemState",

			"$provideChatSessionContent",

			"$provideChatSessionInputState",

			"$provideChatSessionProviderOptions",

			"$provideHandleOptionsChange",

			"$refreshChatSessionItems",

			"$resolveChatSessionItem",
		],

		Reason:
			"Chat session workbench-only callback; no Mountain reverse sender",
	},

	"mainThreadCommands.js": {
		Methods: ["$getContributedCommandMetadata"],

		Reason:
			"Command metadata workbench-only callback; Mountain sends ExtHostCommands$ExecuteContributedCommand",
	},

	"mainThreadDebugService.js": {
		Methods: ["$runInTerminal"],

		Reason:
			"Debug workbench-only callback; Mountain uses the reverse debug routes (visualizers and session-name changes are mapped)",
	},

	"mainThreadInteractive.js": {
		Methods: [
			"$willAddInteractiveDocument",

			"$willRemoveInteractiveDocument",
		],

		Reason:
			"Interactive-editor workbench-only callback; no Mountain reverse sender",
	},

	"mainThreadManagedSockets.js": {
		Methods: [
			"$openRemoteSocket",

			"$remoteSocketDrain",

			"$remoteSocketEnd",

			"$remoteSocketWrite",
		],

		Reason:
			"Managed-socket workbench-only callback; no Mountain reverse sender",
	},

	"mainThreadMeteredConnection.js": {
		Methods: [
			"$initializeIsConnectionMetered",

			"$onDidChangeIsConnectionMetered",
		],

		Reason:
			"Metered-connection workbench-only callback; no Mountain reverse sender",
	},

	"mainThreadSpeech.js": {
		Methods: [
			"$cancelKeywordRecognitionSession",

			"$cancelSpeechToTextSession",

			"$cancelTextToSpeechSession",

			"$createKeywordRecognitionSession",

			"$createSpeechToTextSession",

			"$createTextToSpeechSession",

			"$createVoiceLiveSession",

			"$synthesizeSpeech",
		],

		Reason:
			"Speech workbench-only callback; no Mountain reverse sender",
	},

	"mainThreadTimeline.js": {
		Methods: ["$getTimeline"],

		Reason:
			"Timeline workbench-only callback; no Mountain reverse sender",
	},

};

/**
 * Unmapped compiled `mainThread*.js` callbacks that stay workbench-only but
 * live in files whose other callers are now mapped. Keyed by method name;
 * `Files` pins the exact compiled callers so a different file calling the same
 * method still fails the audit.
 */
const WorkbenchOnlyCallbacks: Readonly<
	Record<string, { readonly Files: readonly string[]; readonly Reason: string }>
> = {
	$acceptCommentThreads: {
		Files: ["mainThreadCommentThreadsView.js"],

		Reason:
			"Comment-threads-view workbench callback; no compiled ext-host `$acceptCommentThreads` method and no Mountain sender",
	},

	$revealCommentThread: {
		Files: ["mainThreadCommentThreadsView.js"],

		Reason:
			"Comment-threads-view workbench callback; ext host exposes `$setActiveComment`, which Mountain sends through the comments routes",
	},

	$resolveAuthority: {
		Files: ["mainThreadExtensionService.js"],

		Reason:
			"ExtensionHostProxy workbench-only remote-authority resolution; Mountain has no reverse sender for it",
	},

	$getCanonicalURI: {
		Files: ["mainThreadExtensionService.js"],

		Reason:
			"ExtensionHostProxy workbench-only canonical-URI resolution; Mountain has no reverse sender for it",
	},

	$startExtensionHost: {
		Files: ["mainThreadExtensionService.js"],

		Reason:
			"Cocoon's Drive starts the extension host itself (`$startExtensionHost` is workbench-only); Mountain has no reverse sender",
	},

	$setRemoteEnvironment: {
		Files: ["mainThreadExtensionService.js"],

		Reason:
			"browser ext host has no `$setRemoteEnvironment` method (it exists only in the node/worker ext-host builds); Mountain has no reverse sender",
	},

	$updateRemoteConnectionData: {
		Files: [
			"mainThreadExtensionService.js",
			"mainThreadRemoteConnectionData.js",
		],

		Reason:
			"workbench remote-connection-data callback reached through both the ExtensionHostProxy and the remote-connection service; Mountain has no reverse sender",
	},

	$initializeWorkspace: {
		Files: ["mainThreadWorkspace.js"],

		Reason:
			"Workbench startup callback; Mountain initializes the ext-host workspace through `$deltaWorkSpaceFolders` -> `ExtHostWorkspace.$acceptWorkspaceData`, which `$initializeWorkspace` delegates to",
	},

};

/**
 * Mountain Rust files whose method expression is dynamic and must stay
 * explicit. Keyed by path relative to `Mountain/Configuration/Source`.
 */
const DynamicSenderReasons: Readonly<Record<string, string>> = {
	"Environment/DocumentProvider/Notifications.rs":
		"SendDocumentMetadata forwards a literal from NotifyModelLanguageChanged/NotifyDirtyStateChanged/NotifyReadonlyStateChanged/NotifyEncodingChanged; those literals are extracted as evidence",

	"Environment/FileSystemProvider/Bridge.rs":
		"Send forwards an fs.* literal from Stat/ReadFile/ReadDirectory/WriteFile/CreateDirectory/Delete/Rename/Copy/Watch/Unwatch; those fs.* literals are extracted as evidence",

	"Environment/IPCProvider.rs":
		"IPC provider trait implementation receives the method from its caller; concrete senders are extracted at their call sites",

	"Environment/IPCProvider/Queue.rs":
		"offline notification queue flush replays the method supplied to Enqueue; concrete senders are extracted at their call sites",

	"Environment/TerminalProvider.rs":
		"SendCocoonNotification and SendTerminalProviderRequest forward literals from their callers; those literals are extracted as evidence",

	"Environment/LanguageModelProvider.rs":
		"ReverseRequest forwards a caller-supplied method name; its callers pass literals (provideLanguageModelChatInfo, invokeTool, provideEmbeddings, isFileIgnored, ExtHostAiEmbeddingVector$provideAiEmbeddingVector) checked in source",

	"Environment/OutputProvider/ChannelVisibility.rs":
		"SendNotificationToSideCar builds ExtHostOutputService$setVisibleChannel from Target::Enum::ExtHostOutputService plus a literal suffix; the concrete method is extracted as evidence",

	"Environment/StatusBarProvider/EntryManagement.rs":
		"SendNotificationToSideCar builds ExtHostStatusBar$acceptStaticEntries from Target::Enum::ExtHostStatusBar plus a literal suffix; the concrete method is extracted as evidence",

	"IPC/WindServiceHandlers/Cocoon/Notify.rs":
		"Sky/Wind generic notification passthrough; the method is supplied by the caller, not a fixed reverse route",

	"IPC/WindServiceHandlers/Cocoon/Request.rs":
		"Sky/Wind generic request passthrough; the method is supplied by the caller, not a fixed reverse route",

	"IPC/WindServiceHandlers/Debug.rs":
		"Wind debug command passthrough; the method is supplied by the caller",

	"IPC/WindServiceHandlers/DispatchMatch.rs":
		"Wind generic dispatch passthrough; literal $treeView:* methods are extracted as evidence, other methods are supplied by the caller",

	"Track/Effect/CreateEffectForRequest/Commands.rs":
		"Sky command fallback supplies Fallback_Method; the default ExtHostCommands$ExecuteContributedCommand sender is extracted from CommandProvider",

	"Track/Effect/CreateEffectForRequest/MainThread/MainThreadChat.rs":
		"NotifyPromptFileChange selects the ExtHostChatAgents2$onDidChange* method with a match over a type argument; those literal methods are mapped in Reverse.ts and checked in source",

	"Track/Effect/CreateEffectForRequest/MainThread/MainThreadLanguageModels.rs":
		"ReverseRequest forwards a caller-supplied method name; its callers pass literals (ExtHostChatProvider$*, ExtHostLanguageModelTools$*, ExtHostEmbeddings$*, ExtHostAiRelatedInformation$*, ExtHostAiEmbeddingVector$provideAiEmbeddingVector, ExtHostAiSettingsSearch$startSearch) checked in source",

	"Track/Effect/CreateEffectForRequest/MainThread/MainThreadNotebooks.rs":
		"NotifyExtHost and ReverseRequest forward caller-supplied method names; their callers pass literals (ExtHostNotebook$*, ExtHostNotebookDocuments$*) checked in source",

	"Track/Effect/CreateEffectForRequest/Utilities/Proxy.rs":
		"ProxyCocoon builds the method from Target::Enum plus a caller suffix; concrete call sites are extracted as evidence",

	"Vine/Client/SendNotification.rs":
		"Vine client helper; the method is supplied by its caller",

	"Vine/Client/SendRequest.rs":
		"Vine client helper; the method is supplied by its caller",

	"Vine/Server/MountainVinegRPCService.rs":
		"Vine server generic dispatch; literal $activateByEvent senders are extracted as evidence",

	"RPC/CocoonService/GenericRequest/Passthrough.rs":
		"generic request passthrough dispatches the caller-supplied method through Track; literal scm/* routes are handled by Track claims",

	"Environment/LanguageFeatureProvider/FeatureMethods/InvokeProvider.rs":
		"ForwardCancellable forwards a method chosen by FallbackMethod/Forward::Request_Method; those literals are extracted as evidence",

	"Environment/LanguageFeatureProvider/FeatureMethods/InvokeProviderMethod.rs":
		"InvokeProviderMethod forwards the caller-supplied method; literal callers are extracted as evidence",
};

/** Escapes one literal for use in a regular expression. */
function EscapeRegex(Text: string): string {

	return Text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Reads all files under `Dir` whose basename matches `Predicate`. */
function WalkFiles(
	Dir: string,
	Predicate: (Name: string) => boolean,
): string[] {

	const Out: string[] = [];

	for (const Entry of fs.readdirSync(Dir, { withFileTypes: true })) {
		const Full = path.join(Dir, Entry.name);

		if (Entry.isDirectory()) {
			Out.push(...WalkFiles(Full, Predicate));
		} else if (Entry.isFile() && Predicate(Entry.name)) {
			Out.push(Full);
		}
	}

	return Out.sort();
}

/** Removes Rust line and block comments without touching string literals. */
function StripRustComments(Text: string): string {

	let Out = "";

	let Cursor = 0;

	let InString = false;

	let InBlock = false;

	let InLine = false;

	while (Cursor < Text.length) {
		const Char = Text[Cursor]!;

		const Next = Cursor + 1 < Text.length ? Text[Cursor + 1]! : "\0";

		if (InLine) {
			if (Char === "\n") {
				InLine = false;

				Out += Char;
			}

			Cursor++;

			continue;
		}

		if (InBlock) {
			if (Char === "*" && Next === "/") {
				InBlock = false;

				Cursor += 2;

				continue;
			}

			Cursor++;

			continue;
		}

		if (InString) {
			Out += Char;

			if (Char === "\\") {
				if (Cursor + 1 < Text.length) {
					Out += Text[Cursor + 1]!;

					Cursor += 2;

					continue;
				}
			} else if (Char === '"') {
				InString = false;
			}

			Cursor++;

			continue;
		}

		if (Char === "/" && Next === "/") {
			InLine = true;

			Cursor += 2;

			continue;
		}

		if (Char === "/" && Next === "*") {
			InBlock = true;

			Cursor += 2;

			continue;
		}

		if (Char === '"') {
			InString = true;

			Out += Char;

			Cursor++;

			continue;
		}

		Out += Char;

		Cursor++;
	}

	return Out;
}

/** Finds calls matching `Pattern` and splits their top-level arguments. */
function FindCalls(Text: string, Pattern: RegExp): RustCall[] {

	const Flags = Pattern.flags.includes("g")
		? Pattern.flags

		: `${Pattern.flags}g`;

	const Regex = new RegExp(Pattern.source, Flags);

	const Calls: RustCall[] = [];

	for (const Match of Text.matchAll(Regex)) {
		const Index = Match.index ?? 0;

		const Preceding = Text.slice(Math.max(0, Index - 8), Index);

		if (/fn\s+$/.test(Preceding)) continue;

		const Open = Text.indexOf("(", Index + Match[0].length - 1);

		if (Open < 0) continue;

		let Depth = 0;

		let InString = false;

		let ArgStart = Open + 1;

		const Args: string[] = [];

		for (let Cursor = Open; Cursor < Text.length; Cursor++) {
			const Char = Text[Cursor]!;

			if (InString) {
				if (Char === "\\") {
					Cursor++;

					continue;
				}

				if (Char === '"') InString = false;

				continue;
			}

			if (Char === '"') {
				InString = true;

				continue;
			}

			if (Char === "(" || Char === "[" || Char === "{") {
				Depth++;

				if (Depth === 1 && Char === "(") ArgStart = Cursor + 1;

				continue;
			}

			if (Char === ")" || Char === "]" || Char === "}") {
				Depth--;

				if (Depth === 0 && Char === ")") {
					Args.push(Text.slice(ArgStart, Cursor));

					break;
				}

				continue;
			}

			if (Char === "," && Depth === 1) {
				Args.push(Text.slice(ArgStart, Cursor));

				ArgStart = Cursor + 1;
			}
		}

		Calls.push({
			Args,

			Index,

			Name: Match[0].replace(/\s*\($/, ""),
		});
	}

	return Calls;
}

/** Finds the last `let <Variable> = <rhs>;` before `Before`. */
function PrecedingAssignment(
	Text: string,
	Variable: string,
	Before: number,
): { Index: number; RHS: string } | undefined {

	const Pattern = new RegExp(
		`let\\s+${EscapeRegex(Variable)}\\s*(?::[^=]+)?=\\s*([\\s\\S]*?);`,

		"g",
	);

	let Found: { Index: number; RHS: string } | undefined;

	for (const Match of Text.matchAll(Pattern)) {
		const Index = Match.index ?? 0;

		if (Index >= Before) break;

		Found = { Index, RHS: Match[1]!.trim() };
	}

	return Found;
}

/** Resolves a `Target::Enum::<Variant>` prefix expression. */
function ResolvePrefix(
	Expr: string,
	Text: string,
	Before: number,
): string | undefined {

	const EnumMatch = /(?:Target|IPCTarget)::Enum::([A-Za-z0-9_]+)/.exec(
		Expr,
	);

	if (EnumMatch) return EnumMatch[1];

	const Identifier = /^([A-Za-z_][A-Za-z0-9_]*)$/.exec(Expr.trim());

	if (Identifier) {
		const Assignment = PrecedingAssignment(
			Text,

			Identifier[1]!,

			Before,
		);

		if (Assignment) {
			const Prefix = /(?:Target|IPCTarget)::Enum::([A-Za-z0-9_]+)/.exec(
				Assignment.RHS,
			);

			if (Prefix) return Prefix[1];
		}
	}

	return undefined;
}

/** Resolves one `format!("...", ...)` method expression. */
function ResolveFormat(
	Expr: string,
	Text: string,
	Before: number,
): string | undefined {

	const Calls = FindCalls(Expr, /format!/);

	const Call = Calls[0];

	if (!Call || Call.Args.length < 1) return undefined;

	const TemplateMatch = /^"([^"]*)"$/.exec(Call.Args[0]!.trim());

	if (!TemplateMatch) return undefined;

	let Out = TemplateMatch[1]!;

	for (const Arg of Call.Args.slice(1)) {
		if (!Out.includes("{}")) break;

		const Prefix = ResolvePrefix(Arg, Text, Before);

		if (!Prefix) return undefined;

		Out = Out.replace("{}", Prefix);
	}

	if (Out.includes("{}")) return undefined;

	return Out;
}

/** Resolves a direct string literal, `format!` or vocabulary constant. */
function ResolveDirect(
	Expr: string,
	Text: string,
	Before: number,
): ResolvedMethod {

	let Value = Expr.trim();

	Value = Value.replace(/^&/, "");

	Value = Value.replace(
		/\.(to_string|to_owned|clone|into)\(\)\s*$/,

		"",
	).trim();

	const Literal = /^"([^"]*)"$/.exec(Value);

	if (Literal) return { Kind: "Method", Value: Literal[1]! };

	if (Value.startsWith("format!")) {
		const Formatted = ResolveFormat(Value, Text, Before);

		return Formatted
			? { Kind: "Method", Value: Formatted }

			: { Kind: "Dynamic", Value };
	}

	if (Value.includes("Store::Vocabulary::IPC::Url_Open_External")) {
		return { Kind: "Method", Value: "url:openExternal" };
	}

	return { Kind: "Dynamic", Value };
}

/** Resolves a method argument expression at a call position. */
function ResolveMethodExpr(
	Expr: string,
	Text: string,
	Before: number,
): ResolvedMethod {

	let Value = Expr.trim();

	Value = Value.replace(/^&/, "");

	Value = Value.replace(
		/\.(to_string|to_owned|clone|into)\(\)\s*$/,

		"",
	).trim();

	if (
		Value.startsWith('"') ||
		Value.startsWith("format!") ||
		Value.includes("Store::Vocabulary")
	) {
		return ResolveDirect(Value, Text, Before);
	}

	const Identifier = /^([A-Za-z_][A-Za-z0-9_]*)$/.exec(Value);

	if (Identifier) {
		const Variable = Identifier[1]!;

		const Assignment = PrecedingAssignment(Text, Variable, Before);

		if (Assignment) {
			const RHS = Assignment.RHS;

			if (
				RHS.startsWith('"') ||
				RHS.startsWith("format!") ||
				RHS.includes("Store::Vocabulary")
			) {
				return ResolveDirect(RHS, Text, Assignment.Index);
			}
		}

		return { Kind: "Dynamic", Value: Variable };
	}

	return { Kind: "Dynamic", Value };
}

/** Builds the reverse key/target sets from the imported tables. */
function CollectReverse(): {
	Keys: Set<string>;

	Notifications: Readonly<Record<string, AuditedRoute>>;

	Requests: Readonly<Record<string, AuditedRoute>>;

	Targets: Set<string>;
} {

	const Notifications = ReverseNotifications as Readonly<
		Record<string, AuditedRoute>
	>;

	const Requests = ReverseRequests as Readonly<
		Record<string, AuditedRoute>
	>;

	const Keys = new Set<string>([
		...Object.keys(Notifications),

		...Object.keys(Requests),
	]);

	const Targets = new Set<string>();

	for (const [Method, Route] of [
		...Object.entries(Notifications),

		...Object.entries(Requests),
	]) {
		if (typeof Route.Proxy === "string") {
			Targets.add(Route.Proxy);

			continue;
		}

		const Dynamic = DynamicProxyTargets[Method];

		if (Dynamic) {
			for (const Target of Dynamic) Targets.add(Target);
		}
	}

	return { Keys, Notifications, Requests, Targets };
}

/** Scans the compiled Rest `mainThread*.js` callers for proxy calls. */
function CollectWorkbenchCallers(): Map<string, string[]> {

	const Callers = new Map<string, Set<string>>();

	for (const Dir of MainThreadDirs) {
		for (const File of WalkFiles(
			Dir,

			(Name) => /^mainThread.*\.js$/.test(Name),
		)) {
			const Text = fs.readFileSync(File, "utf8");

			const Name = path.basename(File);

			for (const Match of Text.matchAll(
				/(?:_proxy|proxy|_actual)\.(\$[A-Za-z0-9_]+)/g,
			)) {
				const Method = Match[1]!;

				const Set = Callers.get(Method) ?? new Set<string>();

				Set.add(Name);

				Callers.set(Method, Set);
			}
		}
	}

	const Out = new Map<string, string[]>();

	for (const [Method, Files] of Callers) {
		Out.set(Method, [...Files].sort());
	}

	return Out;
}

/** Scans Mountain's Rust source for cocoon-main senders. */
function CollectMountainSenders(): {
	Dynamic: DynamicSender[];

	Methods: Map<string, string[]>;
} {

	const Methods = new Map<string, Set<string>>();

	const Dynamic: DynamicSender[] = [];

	const AddMethod = (Method: string, File: string): void => {
		if (!Method) return;

		const Set = Methods.get(Method) ?? new Set<string>();

		Set.add(File);

		Methods.set(Method, Set);
	};

	const AddDynamic = (File: string, Expression: string): void => {
		Dynamic.push({ Expression: Expression.trim(), File });
	};

	const SendPattern =
		/(?:SendNotificationToSideCar|SendRequestToSideCar|SendNotification::Fn|SendRequest::Fn|ProxyCocoon|SendRequest|SendNotification)\s*\(/;

	const HelperPattern =
		/(?:SendCocoonNotification|SendDocumentMetadata|SendTerminalProviderRequest)\s*\(/;

	const LanguagePattern =
		/(?:Forward::Request_Method|Hierarchy::Request)\s*\(/;

	for (const File of WalkFiles(
		MountainSource,

		(Name) => Name.endsWith(".rs"),
	)) {
		const Relative = path
			.relative(MountainSource, File)
			.split(path.sep)
			.join("/");

		const Raw = fs.readFileSync(File, "utf8");

		if (
			!/(?:SendNotification|SendRequest|ProxyCocoon|SendCocoonNotification|SendDocumentMetadata|Request_Method|Hierarchy::Request|DispatchSideCarRequest|FallbackMethod|"fs\.|"\$treeView:)/.test(
				Raw,
			)
		) {
			continue;
		}

		const Text = StripRustComments(Raw);

		for (const Call of FindCalls(Text, SendPattern)) {
			const Name = Call.Name;

			if (Call.Args.length < 2) continue;

			if (Name === "ProxyCocoon") {
				if (Call.Args.length < 3) continue;

				const Prefix = ResolvePrefix(
					Call.Args[1]!,

					Text,

					Call.Index,
				);

				const Suffix = ResolveMethodExpr(
					Call.Args[2]!,

					Text,

					Call.Index,
				);

				if (Prefix && Suffix.Kind === "Method") {
					AddMethod(`${Prefix}$${Suffix.Value}`, Relative);
				} else {
					AddDynamic(Relative, `${Call.Args[1]!} | ${Call.Args[2]!}`);
				}

				continue;
			}

			const Resolved = ResolveMethodExpr(
				Call.Args[1]!,

				Text,

				Call.Index,
			);

			if (Resolved.Kind === "Method") {
				AddMethod(Resolved.Value, Relative);
			} else {
				AddDynamic(Relative, Resolved.Value);
			}
		}

		for (const Call of FindCalls(Text, HelperPattern)) {
			if (Call.Args.length < 2) continue;

			const Resolved = ResolveMethodExpr(
				Call.Args[1]!,

				Text,

				Call.Index,
			);

			if (Resolved.Kind === "Method") {
				AddMethod(Resolved.Value, Relative);
			} else {
				AddDynamic(Relative, Resolved.Value);
			}
		}

		for (const Call of FindCalls(Text, LanguagePattern)) {
			if (Call.Args.length < 4) continue;

			const Resolved = ResolveMethodExpr(
				Call.Args[3]!,

				Text,

				Call.Index,
			);

			if (Resolved.Kind === "Method") {
				AddMethod(Resolved.Value, Relative);
			} else {
				AddDynamic(Relative, Resolved.Value);
			}
		}

		if (Relative.endsWith("FeatureMethods/InvokeProvider.rs")) {
			for (const Match of Text.matchAll(
				/"(\$(?:provide|prepare|resolveRenameLocation)[A-Za-z0-9]+)"/g,
			)) {
				AddMethod(Match[1]!, Relative);
			}
		}

		if (Relative === "Environment/FileSystemProvider/Bridge.rs") {
			for (const Match of Text.matchAll(/"fs\.[a-z][A-Za-z0-9]*"/g)) {
				AddMethod(Match[0].slice(1, -1), Relative);
			}
		}

		for (const Match of Text.matchAll(
			/"(\$treeView:[A-Za-z]+)"/g,
		)) {
			AddMethod(Match[1]!, Relative);
		}

		if (Text.includes("DispatchSideCarRequest(")) {
			AddDynamic(Relative, "DispatchSideCarRequest");
		}
	}

	const Out = new Map<string, string[]>();

	for (const [Method, Files] of Methods) {
		Out.set(Method, [...Files].sort());
	}

	return { Dynamic, Methods: Out };
}

/** Returns the classification of one reverse key. */
function ClassifyReverseKey(Method: string): "LegacyAlias" | "Mapped" {

	return LegacyAliasReasons.has(Method) ? "LegacyAlias" : "Mapped";
}

describe("Cocoon reverse audit", () => {
	it("classifies every reverse table key and keeps the tables aligned", () => {
		const { Keys, Notifications, Requests, Targets } = CollectReverse();

		expect(Keys.size).toBeGreaterThan(300);

		expect(Keys.size).toBe(684);

		expect(Targets.size).toBeGreaterThan(150);

		const Unclassified: string[] = [];

		for (const [Method, Route] of Object.entries(Notifications)) {
			expect(Route.Kind, `${Method} notification kind`).toBe(
				"Notification",
			);

			if (!Route.Proxy) Unclassified.push(Method);
		}

		for (const [Method, Route] of Object.entries(Requests)) {
			expect(Route.Kind, `${Method} request kind`).toBe("Request");

			if (!Route.Proxy) Unclassified.push(Method);
		}

		expect(
			Unclassified,

			"reverse routes without a Proxy",
		).toEqual([]);

		for (const Method of Keys) {
			expect(
				["Mapped", "LegacyAlias"],

				`reverse key ${Method}`,
			).toContain(ClassifyReverseKey(Method));
		}

		const MissingLegacy: string[] = [];

		for (const Method of LegacyAliasReasons.keys()) {
			if (!Keys.has(Method)) MissingLegacy.push(Method);
		}

		expect(
			MissingLegacy,

			"legacy alias entries absent from Reverse.ts",
		).toEqual([]);

		const UnknownDynamic: string[] = [];

		for (const [Method, Route] of [
			...Object.entries(Notifications),

			...Object.entries(Requests),
		]) {
			if (
				typeof Route.Proxy !== "string" &&
				!DynamicProxyTargets[Method]
			) {
				UnknownDynamic.push(Method);
			}
		}

		expect(
			UnknownDynamic,

			"dynamic Proxy selectors without an audit entry",
		).toEqual([]);
	});

	it("wave-12 per-method allowlist stays pinned", () => {
		expect(
			Object.keys(WorkbenchOnlyReasons),

			"legacy file-scoped allowlist entries",
		).toEqual([]);

		const Files = Object.keys(WorkbenchOnlyFileMethods).sort();

		expect(Files.length, "WorkbenchOnlyFileMethods files").toBe(15);

		const Methods = Object.values(WorkbenchOnlyFileMethods).reduce(
			(Total, Entry) => Total + Entry.Methods.length,
			0,
		);

		expect(Methods, "WorkbenchOnlyFileMethods methods").toBe(77);

		expect(
			Object.keys(WorkbenchOnlyCallbacks).length,

			"WorkbenchOnlyCallbacks entries",
		).toBe(8);
	});

	it("classifies every compiled workbench mainThread caller", () => {
		const { Keys, Targets } = CollectReverse();

		const Callers = CollectWorkbenchCallers();

		expect(Callers.size).toBeGreaterThan(400);

		const Unclassified: string[] = [];

		const Classified: Array<{
			Method: string;

			Result: "Allowlisted" | "LegacyAlias" | "Mapped";

		}> = [];

		for (const Evidence of [...Callers.entries()]
			.map(([Method, Files]): CallerEvidence => ({
				Files,

				Method,
			}))
			.sort((A, B) => A.Method.localeCompare(B.Method))) {
			const { Files, Method } = Evidence;

			if (Targets.has(Method)) {
				Classified.push({
					Method,

					Result: LegacyAliasReasons.has(Method)
						? "LegacyAlias"

						: "Mapped",
				});

				continue;
			}

			const Callback = WorkbenchOnlyCallbacks[Method];

			const Missing = Files.filter(
				(File) =>
					!(Callback && Callback.Files.includes(File)) &&
					!WorkbenchOnlyFileMethods[File]?.Methods.includes(
						Method,
					) &&
					!WorkbenchOnlyReasons[File],
			);

			if (Missing.length > 0) {
				Unclassified.push(`${Method} (${Missing.join(", ")})`);

				continue;
			}

			Classified.push({ Method, Result: "Allowlisted" });
		}

		expect(
			Unclassified,

			"unclassified compiled workbench mainThread callers",
		).toEqual([]);

		expect(Classified.length).toBe(Callers.size);

		const UnusedCallbacks = Object.keys(WorkbenchOnlyCallbacks)
			.filter((Method) => !Callers.has(Method))
			.sort();

		expect(
			UnusedCallbacks,

			"WorkbenchOnlyCallbacks entries that no compiled caller uses",
		).toEqual([]);

		const MappedCallbacks = Object.keys(WorkbenchOnlyCallbacks)
			.filter((Method) => Targets.has(Method))
			.sort();

		expect(
			MappedCallbacks,

			"WorkbenchOnlyCallbacks entries that now have a reverse target",
		).toEqual([]);

		const UnusedFileMethods = Object.entries(WorkbenchOnlyFileMethods)
			.flatMap(([File, Entry]) =>
				Entry.Methods.filter(
					(Method) =>
						!Callers.get(Method)?.includes(File) ||
						Targets.has(Method),
				).map((Method) => `${File}:${Method}`),
			)
			.sort();

		expect(
			UnusedFileMethods,

			"WorkbenchOnlyFileMethods entries that are not live unmapped callers of that file",
		).toEqual([]);

		const UnusedFiles = Object.keys(WorkbenchOnlyReasons)
			.filter(
				(File) =>
					![...Callers.entries()].some(
						([Method, Files]) =>
							Files.includes(File) &&
							!Targets.has(Method) &&
							!WorkbenchOnlyCallbacks[Method]?.Files.includes(
								File,
							) &&
							!WorkbenchOnlyFileMethods[File]?.Methods.includes(
								Method,
							),
					),
			)
			.sort();

		expect(
			UnusedFiles,

			"WorkbenchOnlyReasons files with no unmapped caller",
		).toEqual([]);

		expect(
			Keys.size,

			"reverse key count sanity",
		).toBeGreaterThan(0);
	});

	it("classifies every Mountain cocoon-main sender and dynamic sender", () => {
		const { Keys } = CollectReverse();

		const { Dynamic, Methods } = CollectMountainSenders();

		expect(Methods.size).toBeGreaterThan(80);

		const Unclassified: string[] = [];

		const Classified: Array<{
			Method: string;

			Result: "Allowlisted" | "LegacyAlias" | "Mapped";

		}> = [];

		for (const Method of [...Methods.keys()].sort()) {
			if (Keys.has(Method)) {
				Classified.push({
					Method,

					Result: ClassifyReverseKey(Method),
				});

				continue;
			}

			const Intentional = IntentionalUnmappedSenders[Method];

			if (Intentional) {
				Classified.push({ Method, Result: "Allowlisted" });

				continue;
			}

			const Tier = TierChannelPrefixes.find(([Prefix]) =>
				Method.startsWith(Prefix),
			);

			if (Tier) {
				Classified.push({ Method, Result: "Allowlisted" });

				continue;
			}

			const Files = Methods.get(Method) ?? [];

			Unclassified.push(`${Method} (${Files.join(", ")})`);
		}

		expect(
			Unclassified,

			"unclassified Mountain cocoon-main senders",
		).toEqual([]);

		expect(Classified.length).toBe(Methods.size);

		const UnknownDynamic = [
			...new Set(
				Dynamic.map(({ File }) => File).filter(
					(File) => !DynamicSenderReasons[File],
				),
			),
		].sort();

		expect(
			UnknownDynamic,

			"dynamic Mountain sender files without an audit reason",
		).toEqual([]);
	});
});
