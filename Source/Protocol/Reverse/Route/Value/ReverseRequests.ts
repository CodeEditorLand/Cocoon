/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests.ts: ReverseRequests.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests
 *
 * ## Contract
 *
 * - Router for the reverse request table keyed by Mountain method name:
 *   every route row is built by its category route leaf under
 *   `Route/Value/ReverseRequests/`.
 * - Row keys, row order, row values, the `LanguageFeatureRequests`,
 *   `TerminalRequests`, and `SearchRequests` spreads, and the `Object.assign`
 *   merge order are preserved from the original table, including the
 *   `WorkbenchCallbackAliases.js` side-effect import and the `$activate`
 *   alias assignment.
 */

import ActivateRoute from "../../Activate/Route/ActivateRoute.js";
import CommentsLfAuthAuthRequestRoutes from "../../Comments/Auth/Route/CommentsLfAuthAuthRequestRoutes.js";
import CommentsLfAuthCommentRequestRoutes from "../../Comments/Comment/Route/CommentsLfAuthCommentRequestRoutes.js";
import CommentsLfAuthNotebookRequestRoutes from "../../Comments/Notebook/Route/CommentsLfAuthNotebookRequestRoutes.js";
import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";
import CustomEditorRequestRoutes from "../../CustomEditor/Route/CustomEditorRequestRoutes.js";
import WillFileOperationRequestRoutes from "../../Documents/Route/WillFileOperationRequestRoutes.js";
import LanguageFeatureRequests from "../../Language/Feature/Function/LanguageFeatureRequests.js";
import LanguageFeatureLifecycleRequestRoutes from "../../Language/Route/LanguageFeatureLifecycleRequestRoutes.js";
import SemanticTokenRoutes from "../../Language/SemanticToken/Route/SemanticTokenRoutes.js";
import LowFrequencyCallbackRequestRoutes from "../../LowFrequency/Route/LowFrequencyCallbackRequestRoutes.js";
import AuthMCPRequestRoutes from "../../MCP/Auth/Route/AuthMCPRequestRoutes.js";
import LanguageModelNotebookRequestRoutes from "../../Notebook/LanguageModel/Route/LanguageModelNotebookRequestRoutes.js";
import NotebookSerializerRequestRoutes from "../../Notebook/Route/NotebookSerializerRequestRoutes.js";
import ProviderRequestRoutes from "../../Provider/Route/ProviderRequestRoutes.js";
import SCMRequestRoutes from "../../SCM/Route/SCMRequestRoutes.js";
import SearchRequests from "../../Search/Function/SearchRequests.js";
import StartSearchRequestRoutes from "../../Search/Route/StartSearchRequestRoutes.js";
import TaskFlowRequestRoutes from "../../TaskFlow/Route/TaskFlowRequestRoutes.js";
import TerminalRequests from "../../Terminal/Route/TerminalRequests.js";
import TestingRequestRoutes from "../../Testing/Route/TestingRequestRoutes.js";
import TestRunnerRequestRoutes from "../../Testing/Route/TestRunnerRequestRoutes.js";
import URIOpenerRequestRoutes from "../../URIOpener/Route/URIOpenerRequestRoutes.js";
import ExtHostCallbackRequestRoutes from "../../Workbench/ExtHostCallback/Route/ExtHostCallbackRequestRoutes.js";
import WorkbenchCallbackRequestRoutes from "../../Workbench/Route/WorkbenchCallbackRequestRoutes.js";

import "../../Workbench/State/WorkbenchCallbackAliases.js";

import ActivateByEventRoute from "./ReverseRequests/Activate/Function/ActivateByEventRoute.js";
import DeltaExtensionsRoute from "./ReverseRequests/Activate/Function/DeltaExtensionsRoute.js";
import GetAccountsRoute from "./ReverseRequests/Authentication/Function/GetAccountsRoute.js";
import GetSessionRoute from "./ReverseRequests/Authentication/Function/GetSessionRoute.js";
import ExecuteContributedCommandRoute from "./ReverseRequests/Commands/Function/ExecuteContributedCommandRoute.js";
import OnSaveCustomDocumentRoute from "./ReverseRequests/CustomEditor/Function/OnSaveCustomDocumentRoute.js";
import DebugCreateDebugAdapterDescriptorRoute from "./ReverseRequests/Debug/Adapter/Function/DebugCreateDebugAdapterDescriptorRoute.js";
import DebugSendDebugAdapterProtocolRequestRoute from "./ReverseRequests/Debug/Adapter/Function/DebugSendDebugAdapterProtocolRequestRoute.js";
import DebugServiceProvideDebugAdapterRoute from "./ReverseRequests/Debug/Adapter/Function/DebugServiceProvideDebugAdapterRoute.js";
import DebugServiceSendDebugAdapterMessageRoute from "./ReverseRequests/Debug/Adapter/Function/DebugServiceSendDebugAdapterMessageRoute.js";
import DebugServiceStartDebugAdapterSessionRoute from "./ReverseRequests/Debug/Adapter/Function/DebugServiceStartDebugAdapterSessionRoute.js";
import DebugServiceStopDebugAdapterSessionRoute from "./ReverseRequests/Debug/Adapter/Function/DebugServiceStopDebugAdapterSessionRoute.js";
import DebugStartDebugAdapterSessionRoute from "./ReverseRequests/Debug/Adapter/Function/DebugStartDebugAdapterSessionRoute.js";
import DebugStopDebugAdapterSessionRoute from "./ReverseRequests/Debug/Adapter/Function/DebugStopDebugAdapterSessionRoute.js";
import DebugProvideDebugConfigurationsRoute from "./ReverseRequests/Debug/Configuration/Function/DebugProvideDebugConfigurationsRoute.js";
import DebugResolveDebugConfigurationRoute from "./ReverseRequests/Debug/Configuration/Function/DebugResolveDebugConfigurationRoute.js";
import DebugResolveDebugConfigurationWithSubstitutedVariablesRoute from "./ReverseRequests/Debug/Configuration/Function/DebugResolveDebugConfigurationWithSubstitutedVariablesRoute.js";
import DebugServiceProvideDebugConfigurationsRoute from "./ReverseRequests/Debug/Configuration/Function/DebugServiceProvideDebugConfigurationsRoute.js";
import DebugServiceResolveDebugConfigurationRoute from "./ReverseRequests/Debug/Configuration/Function/DebugServiceResolveDebugConfigurationRoute.js";
import DebugServiceResolveDebugConfigurationWithSubstitutedVariablesRoute from "./ReverseRequests/Debug/Configuration/Function/DebugServiceResolveDebugConfigurationWithSubstitutedVariablesRoute.js";
import DebugServiceSubstituteVariablesRoute from "./ReverseRequests/Debug/Configuration/Function/DebugServiceSubstituteVariablesRoute.js";
import DebugSubstituteVariablesRoute from "./ReverseRequests/Debug/Configuration/Function/DebugSubstituteVariablesRoute.js";
import AcceptStackFrameFocusRoute from "./ReverseRequests/Debug/Focus/Function/AcceptStackFrameFocusRoute.js";
import DebugFocusStackFrameRoute from "./ReverseRequests/Debug/Focus/Function/DebugFocusStackFrameRoute.js";
import AcceptDebugSessionStartedRoute from "./ReverseRequests/Debug/Session/Function/AcceptDebugSessionStartedRoute.js";
import AcceptDebugSessionTerminatedRoute from "./ReverseRequests/Debug/Session/Function/AcceptDebugSessionTerminatedRoute.js";
import ProvideDecorationsRoute from "./ReverseRequests/Decorations/Function/ProvideDecorationsRoute.js";
import ExtHostDocumentContentProvidersProvideTextDocumentContentRoute from "./ReverseRequests/Documents/Function/ExtHostDocumentContentProvidersProvideTextDocumentContentRoute.js";
import ProvideTextDocumentContentRoute from "./ReverseRequests/Documents/Function/ProvideTextDocumentContentRoute.js";
import FSCloseRoute from "./ReverseRequests/FileSystem/Handle/Function/FSCloseRoute.js";
import FSOpenRoute from "./ReverseRequests/FileSystem/Handle/Function/FSOpenRoute.js";
import FSReadRoute from "./ReverseRequests/FileSystem/Handle/Function/FSReadRoute.js";
import FSWriteRoute from "./ReverseRequests/FileSystem/Handle/Function/FSWriteRoute.js";
import FSAcceptProviderInfosRoute from "./ReverseRequests/FileSystem/Provider/Function/FSAcceptProviderInfosRoute.js";
import FSReadDirectoryRoute from "./ReverseRequests/FileSystem/Read/Function/FSReadDirectoryRoute.js";
import FSReadFileRoute from "./ReverseRequests/FileSystem/Read/Function/FSReadFileRoute.js";
import FSStatRoute from "./ReverseRequests/FileSystem/Read/Function/FSStatRoute.js";
import FSUnwatchRoute from "./ReverseRequests/FileSystem/Watch/Function/FSUnwatchRoute.js";
import FSWatchRoute from "./ReverseRequests/FileSystem/Watch/Function/FSWatchRoute.js";
import FSCopyRoute from "./ReverseRequests/FileSystem/Write/Function/FSCopyRoute.js";
import FSDeleteRoute from "./ReverseRequests/FileSystem/Write/Function/FSDeleteRoute.js";
import FSMakeDirectoryRoute from "./ReverseRequests/FileSystem/Write/Function/FSMakeDirectoryRoute.js";
import FSRenameRoute from "./ReverseRequests/FileSystem/Write/Function/FSRenameRoute.js";
import FSWriteFileRoute from "./ReverseRequests/FileSystem/Write/Function/FSWriteFileRoute.js";
import ExtHostQuickDiffProvideOriginalResourceRoute from "./ReverseRequests/QuickDiff/Function/ExtHostQuickDiffProvideOriginalResourceRoute.js";
import QuickDiffProvideOriginalResourceRoute from "./ReverseRequests/QuickDiff/Function/QuickDiffProvideOriginalResourceRoute.js";
import QuickInputPollRoute from "./ReverseRequests/QuickInput/Function/QuickInputPollRoute.js";
import QuickInputResolveInputRoute from "./ReverseRequests/QuickInput/Function/QuickInputResolveInputRoute.js";
import QuickInputResolveShowRoute from "./ReverseRequests/QuickInput/Function/QuickInputResolveShowRoute.js";
import QuickInputValidateRoute from "./ReverseRequests/QuickInput/Function/QuickInputValidateRoute.js";
import ExtHostSCMProvideOriginalResourceRoute from "./ReverseRequests/SCM/Function/ExtHostSCMProvideOriginalResourceRoute.js";
import ExtHostSCMProvideSecondaryOriginalResourceRoute from "./ReverseRequests/SCM/Function/ExtHostSCMProvideSecondaryOriginalResourceRoute.js";
import SCMProvideArtifactGroupsRoute from "./ReverseRequests/SCM/Function/SCMProvideArtifactGroupsRoute.js";
import SCMProvideArtifactsRoute from "./ReverseRequests/SCM/Function/SCMProvideArtifactsRoute.js";
import SCMProvideHistoryItemsRoute from "./ReverseRequests/SCM/Function/SCMProvideHistoryItemsRoute.js";
import SCMProvideOriginalResourceRoute from "./ReverseRequests/SCM/Function/SCMProvideOriginalResourceRoute.js";
import SCMProvideSecondaryOriginalResourceRoute from "./ReverseRequests/SCM/Function/SCMProvideSecondaryOriginalResourceRoute.js";
import SCMValidateInputRoute from "./ReverseRequests/SCM/Function/SCMValidateInputRoute.js";
import ProvideStatusbarTooltipRoute from "./ReverseRequests/StatusBar/Function/ProvideStatusbarTooltipRoute.js";
import ExtHostTestingRunTestsRoute from "./ReverseRequests/Testing/Function/ExtHostTestingRunTestsRoute.js";
import TestingConfigureRunProfileRoute from "./ReverseRequests/Testing/Function/TestingConfigureRunProfileRoute.js";
import TestingExpandTestRoute from "./ReverseRequests/Testing/Function/TestingExpandTestRoute.js";
import TestingGetRelatedCodeRoute from "./ReverseRequests/Testing/Function/TestingGetRelatedCodeRoute.js";
import TestingPollRoute from "./ReverseRequests/Testing/Function/TestingPollRoute.js";
import TestingRefreshTestsRoute from "./ReverseRequests/Testing/Function/TestingRefreshTestsRoute.js";
import TestingRunControllerTestsRoute from "./ReverseRequests/Testing/Function/TestingRunControllerTestsRoute.js";
import TestingRunTestsRoute from "./ReverseRequests/Testing/Function/TestingRunTestsRoute.js";
import TestingStartContinuousRunRoute from "./ReverseRequests/Testing/Function/TestingStartContinuousRunRoute.js";
import ExtHostTreeViewGetChildrenRoute from "./ReverseRequests/Tree/Function/ExtHostTreeViewGetChildrenRoute.js";
import ExtHostTreeViewGetTreeItemRoute from "./ReverseRequests/Tree/Function/ExtHostTreeViewGetTreeItemRoute.js";
import GetTreeChildrenRoute from "./ReverseRequests/Tree/Function/GetTreeChildrenRoute.js";
import ProvideTreeChildrenRoute from "./ReverseRequests/Tree/Function/ProvideTreeChildrenRoute.js";
import TreeHandleDragRoute from "./ReverseRequests/Tree/Function/TreeHandleDragRoute.js";
import TreeHandleDropRoute from "./ReverseRequests/Tree/Function/TreeHandleDropRoute.js";
import URIHandleRoute from "./ReverseRequests/URIHandler/Function/URIHandleRoute.js";
import DeserializeWebviewPanelRoute from "./ReverseRequests/Webview/Function/DeserializeWebviewPanelRoute.js";
import DeserializeWebviewRoute from "./ReverseRequests/Webview/Function/DeserializeWebviewRoute.js";
import ResolveWebviewViewRoute from "./ReverseRequests/Webview/Function/ResolveWebviewViewRoute.js";

/** Reverse request table keyed by Mountain method name. */

const ReverseRequests: Readonly<Record<string, ReverseRoute>> = {
	$activateByEvent: ActivateByEventRoute(),

	$deltaExtensions: DeltaExtensionsRoute(),

	"webview.resolveView": ResolveWebviewViewRoute(),

	"tree.handleDrag": TreeHandleDragRoute(),

	"tree.handleDrop": TreeHandleDropRoute(),

	"scm.provideOriginalResource": SCMProvideOriginalResourceRoute(),

	// Secondary SCM quick-diff provider (`SourceControl.secondaryQuickDiffProvider`)
	// and contributed quick-diff providers (`workspace.registerQuickDiffProvider`)
	// live in two different ext-host namespaces. Sky calls these wire names; the
	// vanilla `ExtHostSCM$*` / `ExtHostQuickDiff$*` spellings are accepted too.

	"scm.provideSecondaryOriginalResource":
		SCMProvideSecondaryOriginalResourceRoute(),

	ExtHostSCM$provideSecondaryOriginalResource:
		ExtHostSCMProvideSecondaryOriginalResourceRoute(),

	ExtHostSCM$provideOriginalResource:
		ExtHostSCMProvideOriginalResourceRoute(),

	"quickDiff.provideOriginalResource":
		QuickDiffProvideOriginalResourceRoute(),

	ExtHostQuickDiff$provideOriginalResource:
		ExtHostQuickDiffProvideOriginalResourceRoute(),

	"scm.provideHistoryItems": SCMProvideHistoryItemsRoute(),

	"scm.provideArtifactGroups": SCMProvideArtifactGroupsRoute(),

	"scm.provideArtifacts": SCMProvideArtifactsRoute(),

	"scm.validateInput": SCMValidateInputRoute(),

	"webview.deserialize": DeserializeWebviewRoute(),

	ExtHostCustomEditors$onSaveCustomDocument: OnSaveCustomDocumentRoute(),

	"debug.focusStackFrame": DebugFocusStackFrameRoute(),

	// ---- Sky workbench UI: decorations, URI dispatch, testing, quick input ----

	"decorations.provide": ProvideDecorationsRoute(),

	"uri.handle": URIHandleRoute(),

	"test.runTests": TestingRunTestsRoute(),

	"test.refreshTests": TestingRefreshTestsRoute(),

	"test.configureRunProfile": TestingConfigureRunProfileRoute(),

	"test.startContinuousRun": TestingStartContinuousRunRoute(),

	"test.expandTest": TestingExpandTestRoute(),

	"test.getRelatedCode": TestingGetRelatedCodeRoute(),

	"test.poll": TestingPollRoute(),

	"quickInput.poll": QuickInputPollRoute(),

	"quickInput.resolveShow": QuickInputResolveShowRoute(),

	"quickInput.resolveInput": QuickInputResolveInputRoute(),

	"quickInput.validate": QuickInputValidateRoute(),

	// =====================================================================
	// Mountain document-content / tree / status-bar / commands /
	// authentication / debug reverse requests (non-language-feature families).
	// =====================================================================

	$provideTextDocumentContent: ProvideTextDocumentContentRoute(),

	$provideTreeChildren: ProvideTreeChildrenRoute(),

	$getChildren: GetTreeChildrenRoute(),

	ExtHostTreeView$getChildren: ExtHostTreeViewGetChildrenRoute(),

	ExtHostStatusBar$ProvideStatusbarTooltip: ProvideStatusbarTooltipRoute(),

	ExtHostCommands$ExecuteContributedCommand: ExecuteContributedCommandRoute(),

	ExtHostAuthentication$getSession: GetSessionRoute(),

	ExtHostAuthentication$getAccounts: GetAccountsRoute(),

	ExtHostDebug$resolveDebugConfiguration:
		DebugResolveDebugConfigurationRoute(),

	ExtHostDebug$createDebugAdapterDescriptor:
		DebugCreateDebugAdapterDescriptorRoute(),

	// =====================================================================
	// Mountain remote file-system provider bridge (remote-fs-bridge):
	// fs.* -> ExtHostFileSystem.$stat/$readdir/$readFile/$writeFile/
	// $mkdir/$delete/$rename/$copy.
	// =====================================================================

	"fs.stat": FSStatRoute(),

	"fs.readdir": FSReadDirectoryRoute(),

	"fs.readFile": FSReadFileRoute(),

	"fs.writeFile": FSWriteFileRoute(),

	"fs.mkdir": FSMakeDirectoryRoute(),

	"fs.delete": FSDeleteRoute(),

	"fs.rename": FSRenameRoute(),

	"fs.copy": FSCopyRoute(),

	// =====================================================================
	// Remote file-system provider bridge follow-ups (remote-fs-bridge):
	// fs.watch/unwatch/open/close/read/write and fs.acceptProviderInfos ->
	// ExtHostFileSystem / ExtHostFileSystemInfo.
	// =====================================================================

	"fs.watch": FSWatchRoute(),

	"fs.unwatch": FSUnwatchRoute(),

	"fs.open": FSOpenRoute(),

	"fs.close": FSCloseRoute(),

	"fs.read": FSReadRoute(),

	"fs.write": FSWriteRoute(),

	"fs.acceptProviderInfos": FSAcceptProviderInfosRoute(),

	// =====================================================================
	// Legacy Mountain request shims mapped to vanilla ExtHostContext proxies
	// (reverse-legacy-mapping): test runs, debug adapter session/DAP frames,
	// tree item resolution and restored webview panels.
	// =====================================================================

	ExtHostTesting$runTests: ExtHostTestingRunTestsRoute(),

	ExtHostTesting$runControllerTests: TestingRunControllerTestsRoute(),

	ExtHostDebug$startDASession: DebugStartDebugAdapterSessionRoute(),

	ExtHostDebug$stopDASession: DebugStopDebugAdapterSessionRoute(),

	ExtHostDebug$sendDAPRequest: DebugSendDebugAdapterProtocolRequestRoute(),

	ExtHostTreeView$getTreeItem: ExtHostTreeViewGetTreeItemRoute(),

	ExtHostWebviewPanels$deserializeWebviewPanel:
		DeserializeWebviewPanelRoute(),

	// Vanilla workbench-originated alias for the Mountain legacy route above.

	ExtHostDocumentContentProviders$provideTextDocumentContent:
		ExtHostDocumentContentProvidersProvideTextDocumentContentRoute(),

	// =====================================================================
	// Vanilla ExtHostDebugService request names (debug flow).
	// `ExtHostDebugService$*` are the vanilla proxy names; Mountain's legacy
	// `ExtHostDebug$*` names above stay as aliases.
	// =====================================================================

	ExtHostDebugService$resolveDebugConfiguration:
		DebugServiceResolveDebugConfigurationRoute(),

	ExtHostDebugService$resolveDebugConfigurationWithSubstitutedVariables:
		DebugServiceResolveDebugConfigurationWithSubstitutedVariablesRoute(),

	ExtHostDebug$resolveDebugConfigurationWithSubstitutedVariables:
		DebugResolveDebugConfigurationWithSubstitutedVariablesRoute(),

	ExtHostDebugService$provideDebugConfigurations:
		DebugServiceProvideDebugConfigurationsRoute(),

	ExtHostDebug$provideDebugConfigurations:
		DebugProvideDebugConfigurationsRoute(),

	ExtHostDebugService$provideDebugAdapter:
		DebugServiceProvideDebugAdapterRoute(),

	ExtHostDebugService$startDASession:
		DebugServiceStartDebugAdapterSessionRoute(),

	ExtHostDebugService$stopDASession:
		DebugServiceStopDebugAdapterSessionRoute(),

	ExtHostDebugService$sendDAMessage:
		DebugServiceSendDebugAdapterMessageRoute(),

	// Void ext-host debug methods may also be sent as `cocoon:request` by the
	// workbench; accept them under the vanilla name in this table too.

	ExtHostDebugService$acceptDebugSessionStarted:
		AcceptDebugSessionStartedRoute(),

	ExtHostDebugService$acceptDebugSessionTerminated:
		AcceptDebugSessionTerminatedRoute(),

	ExtHostDebugService$acceptStackFrameFocus: AcceptStackFrameFocusRoute(),

	ExtHostDebugService$substituteVariables:
		DebugServiceSubstituteVariablesRoute(),

	ExtHostDebug$substituteVariables: DebugSubstituteVariablesRoute(),

	...LanguageFeatureRequests(),

	...TerminalRequests(),

	...SearchRequests(),
};

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,

	TaskFlowRequestRoutes(),
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,

	CustomEditorRequestRoutes(),
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,

	ProviderRequestRoutes,
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,

	WillFileOperationRequestRoutes,
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,

	ExtHostCallbackRequestRoutes,
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,

	LanguageFeatureLifecycleRequestRoutes,
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,

	LanguageModelNotebookRequestRoutes,
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,

	AuthMCPRequestRoutes,
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,

	TestingRequestRoutes,
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,

	LowFrequencyCallbackRequestRoutes,
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,

	SCMRequestRoutes,
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,

	CommentsLfAuthCommentRequestRoutes,
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,

	CommentsLfAuthAuthRequestRoutes,
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,

	CommentsLfAuthNotebookRequestRoutes,
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,

	WorkbenchCallbackRequestRoutes,
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,

	URIOpenerRequestRoutes,
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,

	{ $activate: ActivateRoute },
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,

	StartSearchRequestRoutes,
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,

	NotebookSerializerRequestRoutes,
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,

	TestRunnerRequestRoutes,
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,

	SemanticTokenRoutes,
);

export default ReverseRequests;
