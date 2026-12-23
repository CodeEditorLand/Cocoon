/**
 * # Cocoon/Source/Protocol/Generated/ReversePolicy.ts: authored reverse-route policy and Phase 0 route facts.
 *
 * @module Protocol/Generated/ReversePolicy
 *
 * ## Contract
 *
 * - `RouteFacts`: the Phase 0 parity snapshot of the live reverse tables in
 *   `Protocol/Reverse.ts` (688 rows: 347 notifications and 341 requests over
 *   684 distinct keys; `Key`, `Kind`, `Shape`, `Proxy`). It is
 *   the committed input of `Maintain Derive::Reverse`; the generator
 *   validates every `Shape` against `Element/Rest/Generated/Fact/proxies.json`,
 *   scans the Mountain senders for `Source`/`HandlerId` evidence, and
 *   `Maintain Codegen::Reverse` emits `Generated/ReverseRoutes.ts`. The
 *   temporary parity test proves these facts still equal the live tables.
 * - `LegacyAliasGroups`, `IntentionalUnmappedSenders`, `TierChannelPrefixes`,
 *   `DynamicProxyTargets`, `DynamicShapeTargets`, `WorkbenchOnlyReasons`,
 *   `WorkbenchOnlyFileMethods`, `WorkbenchOnlyCallbacks` and
 *   `DynamicSenderReasons`: the authored policy table consumed by
 *   `Derive::Reverse` and by `Test/Protocol/ReverseAudit.test.ts`.
 * - `MUST` be the single committed policy table: `ReverseAudit.test.ts`
 *   imports these values instead of carrying its own copies.
 *
 * ## Limits
 *
 * - Phase 0 only: `RouteFacts` is a snapshot of the hand tables, not yet
 *   derived from the Rest protocol facts and sender scan. The generator
 *   enriches and validates it; Phase 1 replaces the snapshot with derivation.
 * - Dynamic selectors are recorded as `|`-joined target unions in `RouteFacts`;
 *   the parity test resolves them through `DynamicShapeTargets` and
 *   `DynamicProxyTargets`.
 *
 * Because: the generator, the audit and the parity test share one table, so
 * policy drift is one edit instead of three.
 */

export const RouteFacts: ReadonlyArray<{ readonly Key: string; readonly Kind: "Notification" | "Request"; readonly Shape: string; readonly Proxy: string }> = [
	{
		"Key": "$acceptActiveColorTheme",
		"Kind": "Notification",
		"Shape": "ExtHostTheming",
		"Proxy": "$onColorThemeChange"
	},
	{
		"Key": "$acceptActiveTerminalChanged",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$acceptActiveTerminalChanged"
	},
	{
		"Key": "$acceptConfigurationChanged",
		"Kind": "Notification",
		"Shape": "ExtHostConfiguration",
		"Proxy": "$acceptConfigurationChanged"
	},
	{
		"Key": "$acceptDebugSessionNameChanged",
		"Kind": "Notification",
		"Shape": "ExtHostDebugService",
		"Proxy": "$acceptDebugSessionNameChanged"
	},
	{
		"Key": "$acceptDefaultProfile",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$acceptDefaultProfile"
	},
	{
		"Key": "$acceptDiagnosticsChanged",
		"Kind": "Notification",
		"Shape": "ExtHostDiagnostics",
		"Proxy": "$acceptMarkersChange"
	},
	{
		"Key": "$acceptDidCreateFiles",
		"Kind": "Notification",
		"Shape": "ExtHostFileSystemEventService",
		"Proxy": "$onDidRunFileOperation"
	},
	{
		"Key": "$acceptDidDeleteFiles",
		"Kind": "Notification",
		"Shape": "ExtHostFileSystemEventService",
		"Proxy": "$onDidRunFileOperation"
	},
	{
		"Key": "$acceptDidExecuteCommand",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$acceptDidExecuteCommand"
	},
	{
		"Key": "$acceptDidRenameFiles",
		"Kind": "Notification",
		"Shape": "ExtHostFileSystemEventService",
		"Proxy": "$onDidRunFileOperation"
	},
	{
		"Key": "$acceptDirtyStateChanged",
		"Kind": "Notification",
		"Shape": "ExtHostDocuments",
		"Proxy": "$acceptDirtyStateChanged"
	},
	{
		"Key": "$acceptDocumentAndEditorsDelta",
		"Kind": "Notification",
		"Shape": "ExtHostNotebook",
		"Proxy": "$acceptDocumentAndEditorsDelta"
	},
	{
		"Key": "$acceptEditorTabModel",
		"Kind": "Notification",
		"Shape": "ExtHostEditorTabs",
		"Proxy": "$acceptEditorTabModel"
	},
	{
		"Key": "$acceptEditorViewColumns",
		"Kind": "Notification",
		"Shape": "ExtHostNotebookEditors",
		"Proxy": "$acceptEditorViewColumns"
	},
	{
		"Key": "$acceptEditorVisibleRangesChanged",
		"Kind": "Notification",
		"Shape": "ExtHostEditors",
		"Proxy": "$acceptEditorPropertiesChanged"
	},
	{
		"Key": "$acceptEmbeddingModels",
		"Kind": "Notification",
		"Shape": "ExtHostEmbeddings",
		"Proxy": "$acceptEmbeddingModels"
	},
	{
		"Key": "$acceptEncodingChanged",
		"Kind": "Notification",
		"Shape": "ExtHostDocuments",
		"Proxy": "$acceptEncodingChanged"
	},
	{
		"Key": "$acceptExecutedTerminalCommand",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$acceptDidExecuteCommand"
	},
	{
		"Key": "$acceptInlineCompletionsUnificationState",
		"Kind": "Notification",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$acceptInlineCompletionsUnificationState"
	},
	{
		"Key": "$acceptKernelMessageFromRenderer",
		"Kind": "Notification",
		"Shape": "ExtHostNotebookKernels",
		"Proxy": "$acceptKernelMessageFromRenderer"
	},
	{
		"Key": "$acceptLanguageIds",
		"Kind": "Notification",
		"Shape": "ExtHostLanguages",
		"Proxy": "$acceptLanguageIds"
	},
	{
		"Key": "$acceptLinkPresentation",
		"Kind": "Notification",
		"Shape": "ExtHostDataChannels",
		"Proxy": "$acceptLinkPresentation"
	},
	{
		"Key": "$acceptLinkPresentationRules",
		"Kind": "Notification",
		"Shape": "ExtHostDataChannels",
		"Proxy": "$acceptLinkPresentationRules"
	},
	{
		"Key": "$acceptMarkersChange",
		"Kind": "Notification",
		"Shape": "ExtHostDiagnostics",
		"Proxy": "$acceptMarkersChange"
	},
	{
		"Key": "$acceptModelAdded",
		"Kind": "Notification",
		"Shape": "ExtHostDocumentsAndEditors",
		"Proxy": "$acceptDocumentsAndEditorsDelta"
	},
	{
		"Key": "$acceptModelChanged",
		"Kind": "Notification",
		"Shape": "ExtHostDocuments",
		"Proxy": "$acceptModelChanged"
	},
	{
		"Key": "$acceptModelLanguageChanged",
		"Kind": "Notification",
		"Shape": "ExtHostDocuments",
		"Proxy": "$acceptModelLanguageChanged"
	},
	{
		"Key": "$acceptModelRemoved",
		"Kind": "Notification",
		"Shape": "ExtHostDocumentsAndEditors",
		"Proxy": "$acceptDocumentsAndEditorsDelta"
	},
	{
		"Key": "$acceptModelSaved",
		"Kind": "Notification",
		"Shape": "ExtHostDocuments",
		"Proxy": "$acceptModelSaved"
	},
	{
		"Key": "$acceptNotebookAssociation",
		"Kind": "Notification",
		"Shape": "ExtHostNotebookKernels",
		"Proxy": "$acceptNotebookAssociation"
	},
	{
		"Key": "$acceptProcessAckDataEvent",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$acceptProcessAckDataEvent"
	},
	{
		"Key": "$acceptProcessInput",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$acceptProcessInput"
	},
	{
		"Key": "$acceptProcessRequestCwd",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$acceptProcessRequestCwd"
	},
	{
		"Key": "$acceptProcessRequestInitialCwd",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$acceptProcessRequestInitialCwd"
	},
	{
		"Key": "$acceptProcessRequestLatency",
		"Kind": "Request",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$acceptProcessRequestLatency"
	},
	{
		"Key": "$acceptProcessResize",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$acceptProcessResize"
	},
	{
		"Key": "$acceptProcessShutdown",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$acceptProcessShutdown"
	},
	{
		"Key": "$acceptReadonlyStateChanged",
		"Kind": "Notification",
		"Shape": "ExtHostDocuments",
		"Proxy": "$acceptReadonlyStateChanged"
	},
	{
		"Key": "$acceptSourceControlDiffInformation",
		"Kind": "Notification",
		"Shape": "ExtHostQuickDiff",
		"Proxy": "$acceptSourceControlDiffInformation"
	},
	{
		"Key": "$acceptStaticEntries",
		"Kind": "Notification",
		"Shape": "ExtHostStatusBar",
		"Proxy": "$acceptStaticEntries"
	},
	{
		"Key": "$acceptSyntaxHighlightingThemeChanged",
		"Kind": "Notification",
		"Shape": "ExtHostLanguages",
		"Proxy": "$acceptSyntaxHighlightingThemeChanged"
	},
	{
		"Key": "$acceptTabGroupUpdate",
		"Kind": "Notification",
		"Shape": "ExtHostEditorTabs",
		"Proxy": "$acceptTabGroupUpdate"
	},
	{
		"Key": "$acceptTabOperation",
		"Kind": "Notification",
		"Shape": "ExtHostEditorTabs",
		"Proxy": "$acceptTabOperation"
	},
	{
		"Key": "$acceptTabsChanged",
		"Kind": "Notification",
		"Shape": "ExtHostEditorTabs",
		"Proxy": "$acceptEditorTabModel"
	},
	{
		"Key": "$acceptTerminalClosed",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$acceptTerminalClosed"
	},
	{
		"Key": "$acceptTerminalCwdChange",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalShellIntegration",
		"Proxy": "$cwdChange"
	},
	{
		"Key": "$acceptTerminalDimensions",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$acceptTerminalDimensions"
	},
	{
		"Key": "$acceptTerminalInteraction",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$acceptTerminalInteraction"
	},
	{
		"Key": "$acceptTerminalMaximumDimensions",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$acceptTerminalMaximumDimensions"
	},
	{
		"Key": "$acceptTerminalOpened",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$acceptTerminalOpened"
	},
	{
		"Key": "$acceptTerminalProcessData",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$acceptTerminalProcessData"
	},
	{
		"Key": "$acceptTerminalProcessExit",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$acceptTerminalClosed"
	},
	{
		"Key": "$acceptTerminalProcessId",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$acceptTerminalProcessId"
	},
	{
		"Key": "$acceptTerminalSelection",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$acceptTerminalSelection"
	},
	{
		"Key": "$acceptTerminalShellExecutionEnd",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalShellIntegration",
		"Proxy": "$shellExecutionEnd"
	},
	{
		"Key": "$acceptTerminalShellExecutionStart",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalShellIntegration",
		"Proxy": "$shellExecutionStart"
	},
	{
		"Key": "$acceptTerminalShellIntegrationActivated",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalShellIntegration",
		"Proxy": "$shellIntegrationChange"
	},
	{
		"Key": "$acceptTerminalShellType",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$acceptTerminalShellType"
	},
	{
		"Key": "$acceptTerminalStateChanged",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$acceptTerminalInteraction"
	},
	{
		"Key": "$acceptTerminalTitleChange",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$acceptTerminalTitleChange"
	},
	{
		"Key": "$acceptTextEditorDiffInformationChanged",
		"Kind": "Notification",
		"Shape": "ExtHostEditors",
		"Proxy": "$acceptEditorDiffInformation"
	},
	{
		"Key": "$acceptTextEditorOptionsChanged",
		"Kind": "Notification",
		"Shape": "ExtHostEditors",
		"Proxy": "$acceptEditorPropertiesChanged"
	},
	{
		"Key": "$acceptTextEditorViewColumnChanged",
		"Kind": "Notification",
		"Shape": "ExtHostEditors",
		"Proxy": "$acceptEditorPositionData"
	},
	{
		"Key": "$acceptValue",
		"Kind": "Notification",
		"Shape": "ExtHostStorage",
		"Proxy": "$acceptValue"
	},
	{
		"Key": "$acceptVisibleEditorsChanged",
		"Kind": "Notification",
		"Shape": "ExtHostDocumentsAndEditors",
		"Proxy": "$acceptDocumentsAndEditorsDelta"
	},
	{
		"Key": "$acceptVisibleRangesChanged",
		"Kind": "Notification",
		"Shape": "ExtHostEditors",
		"Proxy": "$acceptEditorPropertiesChanged"
	},
	{
		"Key": "$acceptWorkspaceData",
		"Kind": "Notification",
		"Shape": "ExtHostWorkspace",
		"Proxy": "$acceptWorkspaceData"
	},
	{
		"Key": "$acceptWorkspaceFolderLocations",
		"Kind": "Notification",
		"Shape": "ExtHostWorkspace",
		"Proxy": "$acceptWorkspaceFolderLocations"
	},
	{
		"Key": "$activate",
		"Kind": "Request",
		"Shape": "ExtHostExtensionService",
		"Proxy": "$activate"
	},
	{
		"Key": "$activateByEvent",
		"Kind": "Request",
		"Shape": "ExtHostExtensionService",
		"Proxy": "$activateByEvent"
	},
	{
		"Key": "$activateLink",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$activateLink"
	},
	{
		"Key": "$canOpenUri",
		"Kind": "Request",
		"Shape": "ExtHostUriOpeners",
		"Proxy": "$canOpenUri"
	},
	{
		"Key": "$cancelCells",
		"Kind": "Request",
		"Shape": "ExtHostNotebookKernels",
		"Proxy": "$cancelCells"
	},
	{
		"Key": "$captureCustomTextEditorViewState",
		"Kind": "Request",
		"Shape": "ExtHostCustomEditors",
		"Proxy": "$captureCustomTextEditorViewState"
	},
	{
		"Key": "$changeCheckboxState",
		"Kind": "Notification",
		"Shape": "ExtHostTreeViews",
		"Proxy": "$changeCheckboxState"
	},
	{
		"Key": "$clearCache",
		"Kind": "Request",
		"Shape": "ExtHostSearch",
		"Proxy": "$clearCache"
	},
	{
		"Key": "$closeTerminal",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalShellIntegration",
		"Proxy": "$closeTerminal"
	},
	{
		"Key": "$closeTunnel",
		"Kind": "Notification",
		"Shape": "ExtHostTunnelService",
		"Proxy": "$closeTunnel"
	},
	{
		"Key": "$createCommentThreadTemplate",
		"Kind": "Request",
		"Shape": "ExtHostComments",
		"Proxy": "$createCommentThreadTemplate"
	},
	{
		"Key": "$createContributedProfileTerminal",
		"Kind": "Request",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$createContributedProfileTerminal"
	},
	{
		"Key": "$createLinkPresentationWatcher",
		"Kind": "Request",
		"Shape": "ExtHostDataChannels",
		"Proxy": "$createLinkPresentationWatcher"
	},
	{
		"Key": "$createSession",
		"Kind": "Request",
		"Shape": "ExtHostAuthentication",
		"Proxy": "$createSession"
	},
	{
		"Key": "$createSessionFromChallenges",
		"Kind": "Request",
		"Shape": "ExtHostAuthentication",
		"Proxy": "$createSessionFromChallenges"
	},
	{
		"Key": "$cwdChange",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalShellIntegration",
		"Proxy": "$cwdChange"
	},
	{
		"Key": "$deleteCommentThread",
		"Kind": "Notification",
		"Shape": "ExtHostComments",
		"Proxy": "$deleteCommentThread"
	},
	{
		"Key": "$deltaExtensions",
		"Kind": "Request",
		"Shape": "ExtHostExtensionService",
		"Proxy": "$deltaExtensions"
	},
	{
		"Key": "$deltaWorkSpaceFolders",
		"Kind": "Notification",
		"Shape": "ExtHostWorkspace",
		"Proxy": "$acceptWorkspaceData"
	},
	{
		"Key": "$disposeCustomTextEditorNavigation",
		"Kind": "Notification",
		"Shape": "ExtHostCustomEditors",
		"Proxy": "$disposeCustomTextEditorNavigation"
	},
	{
		"Key": "$disposeLinkPresentationWatcher",
		"Kind": "Notification",
		"Shape": "ExtHostDataChannels",
		"Proxy": "$disposeLinkPresentationWatcher"
	},
	{
		"Key": "$enableExtensionHostSearch",
		"Kind": "Request",
		"Shape": "ExtHostSearch",
		"Proxy": "$enableExtensionHostSearch"
	},
	{
		"Key": "$executeCells",
		"Kind": "Request",
		"Shape": "ExtHostNotebookKernels",
		"Proxy": "$executeCells"
	},
	{
		"Key": "$executeResourceCommand",
		"Kind": "Request",
		"Shape": "ExtHostSCM",
		"Proxy": "$executeResourceCommand"
	},
	{
		"Key": "$expandEnvironmentVariables",
		"Kind": "Request",
		"Shape": "ExtHostMcp",
		"Proxy": "$expandEnvironmentVariables"
	},
	{
		"Key": "$extensionTestsExecute",
		"Kind": "Request",
		"Shape": "ExtHostExtensionService",
		"Proxy": "$extensionTestsExecute"
	},
	{
		"Key": "$fileWatcher:event",
		"Kind": "Notification",
		"Shape": "ExtHostFileSystemEventService",
		"Proxy": "$onFileEvent"
	},
	{
		"Key": "$findExecutable",
		"Kind": "Request",
		"Shape": "ExtHostTask",
		"Proxy": "$findExecutable"
	},
	{
		"Key": "$freeInlineCompletionsList",
		"Kind": "Notification",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$freeInlineCompletionsList"
	},
	{
		"Key": "$getAIName",
		"Kind": "Request",
		"Shape": "ExtHostSearch",
		"Proxy": "$getAIName"
	},
	{
		"Key": "$getChildren",
		"Kind": "Request",
		"Shape": "ExtHostTreeViews",
		"Proxy": "$getChildren"
	},
	{
		"Key": "$getSessions",
		"Kind": "Request",
		"Shape": "ExtHostAuthentication",
		"Proxy": "$getSessions"
	},
	{
		"Key": "$getSessionsFromChallenges",
		"Kind": "Request",
		"Shape": "ExtHostAuthentication",
		"Proxy": "$getSessionsFromChallenges"
	},
	{
		"Key": "$handleInlineCompletionDidShow",
		"Kind": "Notification",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$handleInlineCompletionDidShow"
	},
	{
		"Key": "$handleInlineCompletionEndOfLifetime",
		"Kind": "Notification",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$handleInlineCompletionEndOfLifetime"
	},
	{
		"Key": "$handleInlineCompletionPartialAccept",
		"Kind": "Notification",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$handleInlineCompletionPartialAccept"
	},
	{
		"Key": "$handleInlineCompletionRejection",
		"Kind": "Notification",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$handleInlineCompletionRejection"
	},
	{
		"Key": "$handleInlineCompletionSetCurrentModelId",
		"Kind": "Notification",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$handleInlineCompletionSetCurrentModelId"
	},
	{
		"Key": "$handleInlineCompletionSetProviderOption",
		"Kind": "Notification",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$handleInlineCompletionSetProviderOption"
	},
	{
		"Key": "$handleTextSearchResult",
		"Kind": "Notification",
		"Shape": "ExtHostWorkspace",
		"Proxy": "$handleTextSearchResult"
	},
	{
		"Key": "$hasResolve",
		"Kind": "Request",
		"Shape": "ExtHostTreeViews",
		"Proxy": "$hasResolve"
	},
	{
		"Key": "$initEnvironmentVariableCollections",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$initEnvironmentVariableCollections"
	},
	{
		"Key": "$initializeConfiguration",
		"Kind": "Notification",
		"Shape": "ExtHostConfiguration",
		"Proxy": "$initializeConfiguration"
	},
	{
		"Key": "$initializeTelemetryLevel",
		"Kind": "Notification",
		"Shape": "ExtHostTelemetry",
		"Proxy": "$initializeTelemetryLevel"
	},
	{
		"Key": "$jsonTasksSupported",
		"Kind": "Request",
		"Shape": "ExtHostTask",
		"Proxy": "$jsonTasksSupported"
	},
	{
		"Key": "$onDidChangeActiveNativeWindowHandle",
		"Kind": "Notification",
		"Shape": "ExtHostWindow",
		"Proxy": "$onDidChangeActiveNativeWindowHandle"
	},
	{
		"Key": "$onDidChangeAuthenticationSessions",
		"Kind": "Notification",
		"Shape": "ExtHostAuthentication",
		"Proxy": "$onDidChangeAuthenticationSessions"
	},
	{
		"Key": "$onDidChangeBreakpoints",
		"Kind": "Notification",
		"Shape": "ExtHostDebugService",
		"Proxy": "$acceptBreakpointsDelta"
	},
	{
		"Key": "$onDidChangeDynamicAuthProviderTokens",
		"Kind": "Notification",
		"Shape": "ExtHostAuthentication",
		"Proxy": "$onDidChangeDynamicAuthProviderTokens"
	},
	{
		"Key": "$onDidChangeMcpServerDefinitions",
		"Kind": "Notification",
		"Shape": "ExtHostMcp",
		"Proxy": "$onDidChangeMcpServerDefinitions"
	},
	{
		"Key": "$onDidChangeOnBatteryPower",
		"Kind": "Notification",
		"Shape": "ExtHostPower",
		"Proxy": "$onDidChangeOnBatteryPower"
	},
	{
		"Key": "$onDidChangePassword",
		"Kind": "Notification",
		"Shape": "ExtHostSecretState",
		"Proxy": "$onDidChangePassword"
	},
	{
		"Key": "$onDidChangeSpeedLimit",
		"Kind": "Notification",
		"Shape": "ExtHostPower",
		"Proxy": "$onDidChangeSpeedLimit"
	},
	{
		"Key": "$onDidChangeTelemetryLevel",
		"Kind": "Notification",
		"Shape": "ExtHostTelemetry",
		"Proxy": "$onDidChangeTelemetryLevel"
	},
	{
		"Key": "$onDidChangeThermalState",
		"Kind": "Notification",
		"Shape": "ExtHostPower",
		"Proxy": "$onDidChangeThermalState"
	},
	{
		"Key": "$onDidChangeWindowActive",
		"Kind": "Notification",
		"Shape": "ExtHostWindow",
		"Proxy": "$onDidChangeWindowActive"
	},
	{
		"Key": "$onDidChangeWindowFocus",
		"Kind": "Notification",
		"Shape": "ExtHostWindow",
		"Proxy": "$onDidChangeWindowFocus"
	},
	{
		"Key": "$onDidChangeWorkspaceTrustedFolders",
		"Kind": "Notification",
		"Shape": "ExtHostWorkspace",
		"Proxy": "$onDidChangeWorkspaceTrustedFolders"
	},
	{
		"Key": "$onDidDispose",
		"Kind": "Notification",
		"Shape": "ExtHostEditorInsets",
		"Proxy": "$onDidDispose"
	},
	{
		"Key": "$onDidEndTaskProblemMatchers",
		"Kind": "Notification",
		"Shape": "ExtHostTask",
		"Proxy": "$onDidEndTaskProblemMatchers"
	},
	{
		"Key": "$onDidGrantWorkspaceTrust",
		"Kind": "Notification",
		"Shape": "ExtHostWorkspace",
		"Proxy": "$onDidGrantWorkspaceTrust"
	},
	{
		"Key": "$onDidLockScreen",
		"Kind": "Notification",
		"Shape": "ExtHostPower",
		"Proxy": "$onDidLockScreen"
	},
	{
		"Key": "$onDidReceiveData",
		"Kind": "Notification",
		"Shape": "ExtHostDataChannels",
		"Proxy": "$onDidReceiveData"
	},
	{
		"Key": "$onDidReceiveMessage",
		"Kind": "Notification",
		"Shape": "ExtHostWebviews",
		"Proxy": "$onMessage"
	},
	{
		"Key": "$onDidResume",
		"Kind": "Notification",
		"Shape": "ExtHostPower",
		"Proxy": "$onDidResume"
	},
	{
		"Key": "$onDidStartTaskProblemMatchers",
		"Kind": "Notification",
		"Shape": "ExtHostTask",
		"Proxy": "$onDidStartTaskProblemMatchers"
	},
	{
		"Key": "$onDidSuspend",
		"Kind": "Notification",
		"Shape": "ExtHostPower",
		"Proxy": "$onDidSuspend"
	},
	{
		"Key": "$onDidTunnelsChange",
		"Kind": "Notification",
		"Shape": "ExtHostTunnelService",
		"Proxy": "$onDidTunnelsChange"
	},
	{
		"Key": "$onDidUnlockScreen",
		"Kind": "Notification",
		"Shape": "ExtHostPower",
		"Proxy": "$onDidUnlockScreen"
	},
	{
		"Key": "$onDidUnregisterAuthenticationProvider",
		"Kind": "Notification",
		"Shape": "ExtHostAuthentication",
		"Proxy": "$onDidUnregisterAuthenticationProvider"
	},
	{
		"Key": "$onFileEvent",
		"Kind": "Notification",
		"Shape": "ExtHostFileSystemEventService",
		"Proxy": "$onFileEvent"
	},
	{
		"Key": "$onInputBoxValueChange",
		"Kind": "Notification",
		"Shape": "ExtHostSCM",
		"Proxy": "$onInputBoxValueChange"
	},
	{
		"Key": "$onMessage",
		"Kind": "Notification",
		"Shape": "ExtHostWebviews",
		"Proxy": "$onMessage"
	},
	{
		"Key": "$onMissingCsp",
		"Kind": "Notification",
		"Shape": "ExtHostWebviews",
		"Proxy": "$onMissingCsp"
	},
	{
		"Key": "$onWillRunFileOperation",
		"Kind": "Request",
		"Shape": "ExtHostFileSystemEventService",
		"Proxy": "$onWillRunFileOperation"
	},
	{
		"Key": "$onWillShutdown",
		"Kind": "Notification",
		"Shape": "ExtHostPower",
		"Proxy": "$onWillShutdown"
	},
	{
		"Key": "$openUri",
		"Kind": "Request",
		"Shape": "ExtHostUriOpeners",
		"Proxy": "$openUri"
	},
	{
		"Key": "$postRendererMessage",
		"Kind": "Notification",
		"Shape": "ExtHostNotebookRenderers",
		"Proxy": "$postRendererMessage"
	},
	{
		"Key": "$prepareCallHierarchy",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$prepareCallHierarchy"
	},
	{
		"Key": "$prepareCallHierarchyItems",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$prepareCallHierarchy"
	},
	{
		"Key": "$prepareDocumentPaste",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$prepareDocumentPaste"
	},
	{
		"Key": "$prepareTypeHierarchy",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$prepareTypeHierarchy"
	},
	{
		"Key": "$prepareTypeHierarchyItems",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$prepareTypeHierarchy"
	},
	{
		"Key": "$provideAITextSearchResults",
		"Kind": "Request",
		"Shape": "ExtHostSearch",
		"Proxy": "$provideAITextSearchResults"
	},
	{
		"Key": "$provideCallHierarchyIncomingCalls",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$provideCallHierarchyIncomingCalls"
	},
	{
		"Key": "$provideCallHierarchyOutgoingCalls",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$provideCallHierarchyOutgoingCalls"
	},
	{
		"Key": "$provideCanonicalUri",
		"Kind": "Request",
		"Shape": "ExtHostWorkspace",
		"Proxy": "$provideCanonicalUri"
	},
	{
		"Key": "$provideCodeActions",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$provideCodeActions"
	},
	{
		"Key": "$provideCodeLenses",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$provideCodeLenses"
	},
	{
		"Key": "$provideColorPresentations",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$provideColorPresentations"
	},
	{
		"Key": "$provideCommentingRanges",
		"Kind": "Request",
		"Shape": "ExtHostComments",
		"Proxy": "$provideCommentingRanges"
	},
	{
		"Key": "$provideCompletionItems",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$provideCompletionItems"
	},
	{
		"Key": "$provideDeclaration",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$provideDeclaration"
	},
	{
		"Key": "$provideDefinition",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$provideDefinition"
	},
	{
		"Key": "$provideDocumentColors",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$provideDocumentColors"
	},
	{
		"Key": "$provideDocumentFormattingEdits",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$provideDocumentFormattingEdits"
	},
	{
		"Key": "$provideDocumentHighlights",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$provideDocumentHighlights"
	},
	{
		"Key": "$provideDocumentLinks",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$provideDocumentLinks"
	},
	{
		"Key": "$provideDocumentOnDropEdits",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$provideDocumentOnDropEdits"
	},
	{
		"Key": "$provideDocumentRangeFormattingEdits",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$provideDocumentRangeFormattingEdits"
	},
	{
		"Key": "$provideDocumentRangeSemanticTokens",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$provideDocumentRangeSemanticTokens"
	},
	{
		"Key": "$provideDocumentRangesFormattingEdits",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$provideDocumentRangesFormattingEdits"
	},
	{
		"Key": "$provideDocumentSemanticTokens",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$provideDocumentSemanticTokens"
	},
	{
		"Key": "$provideDocumentSymbols",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$provideDocumentSymbols"
	},
	{
		"Key": "$provideEvaluatableExpression",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$provideEvaluatableExpression"
	},
	{
		"Key": "$provideFileDecoration",
		"Kind": "Request",
		"Shape": "ExtHostDecorations",
		"Proxy": "$provideDecorations"
	},
	{
		"Key": "$provideFileSearchResults",
		"Kind": "Request",
		"Shape": "ExtHostSearch",
		"Proxy": "$provideFileSearchResults"
	},
	{
		"Key": "$provideFoldingRanges",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$provideFoldingRanges"
	},
	{
		"Key": "$provideHover",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$provideHover"
	},
	{
		"Key": "$provideImplementation",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$provideImplementation"
	},
	{
		"Key": "$provideInlayHints",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$provideInlayHints"
	},
	{
		"Key": "$provideInlineCompletions",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$provideInlineCompletions"
	},
	{
		"Key": "$provideInlineValues",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$provideInlineValues"
	},
	{
		"Key": "$provideKernelSourceActions",
		"Kind": "Request",
		"Shape": "ExtHostNotebookKernels",
		"Proxy": "$provideKernelSourceActions"
	},
	{
		"Key": "$provideLinkedEditingRanges",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$provideLinkedEditingRanges"
	},
	{
		"Key": "$provideLinks",
		"Kind": "Request",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$provideLinks"
	},
	{
		"Key": "$provideMultiDocumentHighlights",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$provideMultiDocumentHighlights"
	},
	{
		"Key": "$provideNewSymbolNames",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$provideNewSymbolNames"
	},
	{
		"Key": "$provideOnTypeFormattingEdits",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$provideOnTypeFormattingEdits"
	},
	{
		"Key": "$providePasteEdits",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$providePasteEdits"
	},
	{
		"Key": "$provideReferences",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$provideReferences"
	},
	{
		"Key": "$provideRenameEdits",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$provideRenameEdits"
	},
	{
		"Key": "$provideSelectionRanges",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$provideSelectionRanges"
	},
	{
		"Key": "$provideShare",
		"Kind": "Request",
		"Shape": "ExtHostShare",
		"Proxy": "$provideShare"
	},
	{
		"Key": "$provideSignatureHelp",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$provideSignatureHelp"
	},
	{
		"Key": "$provideStructuralDiff",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$provideStructuralDiff"
	},
	{
		"Key": "$provideTerminalCompletions",
		"Kind": "Request",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$provideTerminalCompletions"
	},
	{
		"Key": "$provideTerminalQuickFixes",
		"Kind": "Request",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$provideTerminalQuickFixes"
	},
	{
		"Key": "$provideTextDocumentContent",
		"Kind": "Request",
		"Shape": "ExtHostDocumentContentProviders",
		"Proxy": "$provideTextDocumentContent"
	},
	{
		"Key": "$provideTextSearchResults",
		"Kind": "Request",
		"Shape": "ExtHostSearch",
		"Proxy": "$provideTextSearchResults"
	},
	{
		"Key": "$provideTreeChildren",
		"Kind": "Request",
		"Shape": "ExtHostTreeViews",
		"Proxy": "$getChildren"
	},
	{
		"Key": "$provideTypeDefinition",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$provideTypeDefinition"
	},
	{
		"Key": "$provideTypeHierarchySubtypes",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$provideTypeHierarchySubtypes"
	},
	{
		"Key": "$provideTypeHierarchySupertypes",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$provideTypeHierarchySupertypes"
	},
	{
		"Key": "$provideVariables",
		"Kind": "Request",
		"Shape": "ExtHostNotebookKernels",
		"Proxy": "$provideVariables"
	},
	{
		"Key": "$provideWorkspaceSymbols",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$provideWorkspaceSymbols"
	},
	{
		"Key": "$readProfile",
		"Kind": "Request",
		"Shape": "ExtHostProfileContentHandlers",
		"Proxy": "$readProfile"
	},
	{
		"Key": "$registerCandidateFinder",
		"Kind": "Notification",
		"Shape": "ExtHostTunnelService",
		"Proxy": "$registerCandidateFinder"
	},
	{
		"Key": "$registerDynamicAuthProvider",
		"Kind": "Request",
		"Shape": "ExtHostAuthentication",
		"Proxy": "$registerDynamicAuthProvider"
	},
	{
		"Key": "$registerXaaAuthProvider",
		"Kind": "Request",
		"Shape": "ExtHostAuthentication",
		"Proxy": "$registerXaaAuthProvider"
	},
	{
		"Key": "$releaseCallHierarchy",
		"Kind": "Notification",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$releaseCallHierarchy"
	},
	{
		"Key": "$releaseCodeActions",
		"Kind": "Notification",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$releaseCodeActions"
	},
	{
		"Key": "$releaseCodeLenses",
		"Kind": "Notification",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$releaseCodeLenses"
	},
	{
		"Key": "$releaseCompletionItems",
		"Kind": "Notification",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$releaseCompletionItems"
	},
	{
		"Key": "$releaseCustomTextEditorViewState",
		"Kind": "Notification",
		"Shape": "ExtHostCustomEditors",
		"Proxy": "$releaseCustomTextEditorViewState"
	},
	{
		"Key": "$releaseDocumentLinks",
		"Kind": "Notification",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$releaseDocumentLinks"
	},
	{
		"Key": "$releaseDocumentOnDropEdits",
		"Kind": "Notification",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$releaseDocumentOnDropEdits"
	},
	{
		"Key": "$releaseDocumentSemanticTokens",
		"Kind": "Notification",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$releaseDocumentSemanticTokens"
	},
	{
		"Key": "$releaseHover",
		"Kind": "Notification",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$releaseHover"
	},
	{
		"Key": "$releaseInlayHints",
		"Kind": "Notification",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$releaseInlayHints"
	},
	{
		"Key": "$releasePasteEdits",
		"Kind": "Notification",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$releasePasteEdits"
	},
	{
		"Key": "$releaseSignatureHelp",
		"Kind": "Notification",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$releaseSignatureHelp"
	},
	{
		"Key": "$releaseTypeHierarchy",
		"Kind": "Notification",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$releaseTypeHierarchy"
	},
	{
		"Key": "$releaseWorkspaceSymbols",
		"Kind": "Notification",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$releaseWorkspaceSymbols"
	},
	{
		"Key": "$removeSession",
		"Kind": "Request",
		"Shape": "ExtHostAuthentication",
		"Proxy": "$removeSession"
	},
	{
		"Key": "$resolveCodeAction",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$resolveCodeAction"
	},
	{
		"Key": "$resolveCodeLens",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$resolveCodeLens"
	},
	{
		"Key": "$resolveCompletionItem",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$resolveCompletionItem"
	},
	{
		"Key": "$resolveCustomTextEditorNavigation",
		"Kind": "Request",
		"Shape": "ExtHostCustomEditors",
		"Proxy": "$resolveCustomTextEditorNavigation"
	},
	{
		"Key": "$resolveDocumentLink",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$resolveDocumentLink"
	},
	{
		"Key": "$resolveDropEdit",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$resolveDropEdit"
	},
	{
		"Key": "$resolveInlayHint",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$resolveInlayHint"
	},
	{
		"Key": "$resolveMcpLaunch",
		"Kind": "Request",
		"Shape": "ExtHostMcp",
		"Proxy": "$resolveMcpLaunch"
	},
	{
		"Key": "$resolveMcpPolicyVariables",
		"Kind": "Request",
		"Shape": "ExtHostMcp",
		"Proxy": "$resolveMcpPolicyVariables"
	},
	{
		"Key": "$resolvePasteEdit",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$resolvePasteEdit"
	},
	{
		"Key": "$resolveRenameLocation",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$resolveRenameLocation"
	},
	{
		"Key": "$resolveTask",
		"Kind": "Request",
		"Shape": "ExtHostTask",
		"Proxy": "$resolveTask"
	},
	{
		"Key": "$resolveVariables",
		"Kind": "Request",
		"Shape": "ExtHostTask",
		"Proxy": "$resolveVariables"
	},
	{
		"Key": "$resolveWorkspaceSymbol",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$resolveWorkspaceSymbol"
	},
	{
		"Key": "$restoreCustomTextEditorViewState",
		"Kind": "Request",
		"Shape": "ExtHostCustomEditors",
		"Proxy": "$restoreCustomTextEditorViewState"
	},
	{
		"Key": "$revealCustomEditorOutlineSymbol",
		"Kind": "Request",
		"Shape": "ExtHostCustomEditors",
		"Proxy": "$revealCustomEditorOutlineSymbol"
	},
	{
		"Key": "$revealCustomTextEditorRange",
		"Kind": "Request",
		"Shape": "ExtHostCustomEditors",
		"Proxy": "$revealCustomTextEditorRange"
	},
	{
		"Key": "$saveNotebook",
		"Kind": "Request",
		"Shape": "ExtHostNotebook",
		"Proxy": "$saveNotebook"
	},
	{
		"Key": "$saveProfile",
		"Kind": "Request",
		"Shape": "ExtHostProfileContentHandlers",
		"Proxy": "$saveProfile"
	},
	{
		"Key": "$searchInNotebooks",
		"Kind": "Request",
		"Shape": "ExtHostNotebook",
		"Proxy": "$searchInNotebooks"
	},
	{
		"Key": "$sendMessage",
		"Kind": "Notification",
		"Shape": "ExtHostMcp",
		"Proxy": "$sendMessage"
	},
	{
		"Key": "$setActiveComment",
		"Kind": "Request",
		"Shape": "ExtHostComments",
		"Proxy": "$setActiveComment"
	},
	{
		"Key": "$setLogLevel",
		"Kind": "Notification",
		"Shape": "ExtHostLogLevelServiceShape",
		"Proxy": "$setLogLevel"
	},
	{
		"Key": "$setSelectedSourceControl",
		"Kind": "Notification",
		"Shape": "ExtHostSCM",
		"Proxy": "$setSelectedSourceControl"
	},
	{
		"Key": "$setVisibleChannel",
		"Kind": "Notification",
		"Shape": "ExtHostOutputService",
		"Proxy": "$setVisibleChannel"
	},
	{
		"Key": "$setWordDefinitions",
		"Kind": "Notification",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$setWordDefinitions"
	},
	{
		"Key": "$shellEnvChange",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalShellIntegration",
		"Proxy": "$shellEnvChange"
	},
	{
		"Key": "$shellExecutionData",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalShellIntegration",
		"Proxy": "$shellExecutionData"
	},
	{
		"Key": "$shellExecutionEnd",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalShellIntegration",
		"Proxy": "$shellExecutionEnd"
	},
	{
		"Key": "$shellExecutionStart",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalShellIntegration",
		"Proxy": "$shellExecutionStart"
	},
	{
		"Key": "$shellIntegrationChange",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalShellIntegration",
		"Proxy": "$shellIntegrationChange"
	},
	{
		"Key": "$shutdown",
		"Kind": "Notification",
		"Shape": "ExtHostExtensionService",
		"Proxy": "$drainExtensionLocks"
	},
	{
		"Key": "$startExtensionTerminal",
		"Kind": "Request",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$startExtensionTerminal"
	},
	{
		"Key": "$startMcp",
		"Kind": "Notification",
		"Shape": "ExtHostMcp",
		"Proxy": "$startMcp"
	},
	{
		"Key": "$startSearch",
		"Kind": "Request",
		"Shape": "ExtHostAiSettingsSearch",
		"Proxy": "$startSearch"
	},
	{
		"Key": "$stopMcp",
		"Kind": "Notification",
		"Shape": "ExtHostMcp",
		"Proxy": "$stopMcp"
	},
	{
		"Key": "$substituteVariables",
		"Kind": "Request",
		"Shape": "ExtHostMcp",
		"Proxy": "$substituteVariables"
	},
	{
		"Key": "$supportsAutomaticNewSymbolNamesTriggerKind",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$supportsAutomaticNewSymbolNamesTriggerKind"
	},
	{
		"Key": "$test_down",
		"Kind": "Request",
		"Shape": "ExtHostExtensionService",
		"Proxy": "$test_down"
	},
	{
		"Key": "$test_latency",
		"Kind": "Request",
		"Shape": "ExtHostExtensionService",
		"Proxy": "$test_latency"
	},
	{
		"Key": "$test_up",
		"Kind": "Request",
		"Shape": "ExtHostExtensionService",
		"Proxy": "$test_up"
	},
	{
		"Key": "$toggleReaction",
		"Kind": "Request",
		"Shape": "ExtHostComments",
		"Proxy": "$toggleReaction"
	},
	{
		"Key": "$treeView:checkboxChanged",
		"Kind": "Notification",
		"Shape": "ExtHostTreeViews",
		"Proxy": "$changeCheckboxState"
	},
	{
		"Key": "$treeView:collapseElement",
		"Kind": "Notification",
		"Shape": "ExtHostTreeViews",
		"Proxy": "$setExpanded"
	},
	{
		"Key": "$treeView:expandElement",
		"Kind": "Notification",
		"Shape": "ExtHostTreeViews",
		"Proxy": "$setExpanded"
	},
	{
		"Key": "$treeView:selectionChanged",
		"Kind": "Notification",
		"Shape": "ExtHostTreeViews",
		"Proxy": "$setSelectionAndFocus"
	},
	{
		"Key": "$treeView:visibilityChanged",
		"Kind": "Notification",
		"Shape": "ExtHostTreeViews",
		"Proxy": "$setVisible"
	},
	{
		"Key": "$updateCommentThread",
		"Kind": "Request",
		"Shape": "ExtHostComments",
		"Proxy": "$updateCommentThread"
	},
	{
		"Key": "$updateCommentThreadTemplate",
		"Kind": "Request",
		"Shape": "ExtHostComments",
		"Proxy": "$updateCommentThreadTemplate"
	},
	{
		"Key": "$waitForInitialCollectionProviders",
		"Kind": "Request",
		"Shape": "ExtHostMcp",
		"Proxy": "$waitForInitialCollectionProviders"
	},
	{
		"Key": "ExtHostAiEmbeddingVector$provideAiEmbeddingVector",
		"Kind": "Request",
		"Shape": "ExtHostAiEmbeddingVector",
		"Proxy": "$provideAiEmbeddingVector"
	},
	{
		"Key": "ExtHostAiRelatedInformation$provideAiRelatedInformation",
		"Kind": "Request",
		"Shape": "ExtHostAiRelatedInformation",
		"Proxy": "$provideAiRelatedInformation"
	},
	{
		"Key": "ExtHostAiSettingsSearch$startSearch",
		"Kind": "Request",
		"Shape": "ExtHostAiSettingsSearch",
		"Proxy": "$startSearch"
	},
	{
		"Key": "ExtHostAuthentication$createSession",
		"Kind": "Request",
		"Shape": "ExtHostAuthentication",
		"Proxy": "$createSession"
	},
	{
		"Key": "ExtHostAuthentication$createSessionFromChallenges",
		"Kind": "Request",
		"Shape": "ExtHostAuthentication",
		"Proxy": "$createSessionFromChallenges"
	},
	{
		"Key": "ExtHostAuthentication$getAccounts",
		"Kind": "Request",
		"Shape": "ExtHostAuthentication",
		"Proxy": "$getSessions"
	},
	{
		"Key": "ExtHostAuthentication$getSession",
		"Kind": "Request",
		"Shape": "ExtHostAuthentication",
		"Proxy": "$getSessions"
	},
	{
		"Key": "ExtHostAuthentication$getSessions",
		"Kind": "Request",
		"Shape": "ExtHostAuthentication",
		"Proxy": "$getSessions"
	},
	{
		"Key": "ExtHostAuthentication$getSessionsFromChallenges",
		"Kind": "Request",
		"Shape": "ExtHostAuthentication",
		"Proxy": "$getSessionsFromChallenges"
	},
	{
		"Key": "ExtHostAuthentication$onDidChangeDynamicAuthProviderTokens",
		"Kind": "Notification",
		"Shape": "ExtHostAuthentication",
		"Proxy": "$onDidChangeDynamicAuthProviderTokens"
	},
	{
		"Key": "ExtHostAuthentication$onDidUnregisterAuthenticationProvider",
		"Kind": "Notification",
		"Shape": "ExtHostAuthentication",
		"Proxy": "$onDidUnregisterAuthenticationProvider"
	},
	{
		"Key": "ExtHostAuthentication$registerDynamicAuthProvider",
		"Kind": "Request",
		"Shape": "ExtHostAuthentication",
		"Proxy": "$registerDynamicAuthProvider"
	},
	{
		"Key": "ExtHostAuthentication$registerXaaAuthProvider",
		"Kind": "Request",
		"Shape": "ExtHostAuthentication",
		"Proxy": "$registerXaaAuthProvider"
	},
	{
		"Key": "ExtHostAuthentication$removeSession",
		"Kind": "Request",
		"Shape": "ExtHostAuthentication",
		"Proxy": "$removeSession"
	},
	{
		"Key": "ExtHostBrowsers$onCDPSessionClosed",
		"Kind": "Notification",
		"Shape": "ExtHostBrowsers",
		"Proxy": "$onCDPSessionClosed"
	},
	{
		"Key": "ExtHostBrowsers$onCDPSessionMessage",
		"Kind": "Notification",
		"Shape": "ExtHostBrowsers",
		"Proxy": "$onCDPSessionMessage"
	},
	{
		"Key": "ExtHostBrowsers$onDidChangeActiveBrowserTab",
		"Kind": "Notification",
		"Shape": "ExtHostBrowsers",
		"Proxy": "$onDidChangeActiveBrowserTab"
	},
	{
		"Key": "ExtHostBrowsers$onDidChangeBrowserTabState",
		"Kind": "Notification",
		"Shape": "ExtHostBrowsers",
		"Proxy": "$onDidChangeBrowserTabState"
	},
	{
		"Key": "ExtHostBrowsers$onDidCloseBrowserTab",
		"Kind": "Notification",
		"Shape": "ExtHostBrowsers",
		"Proxy": "$onDidCloseBrowserTab"
	},
	{
		"Key": "ExtHostBrowsers$onDidOpenBrowserTab",
		"Kind": "Notification",
		"Shape": "ExtHostBrowsers",
		"Proxy": "$onDidOpenBrowserTab"
	},
	{
		"Key": "ExtHostChatAgents2$onDidChangeCustomAgents",
		"Kind": "Notification",
		"Shape": "ExtHostChatAgents2",
		"Proxy": "$onDidChangeCustomAgents"
	},
	{
		"Key": "ExtHostChatAgents2$onDidChangeHooks",
		"Kind": "Notification",
		"Shape": "ExtHostChatAgents2",
		"Proxy": "$onDidChangeHooks"
	},
	{
		"Key": "ExtHostChatAgents2$onDidChangeInstructions",
		"Kind": "Notification",
		"Shape": "ExtHostChatAgents2",
		"Proxy": "$onDidChangeInstructions"
	},
	{
		"Key": "ExtHostChatAgents2$onDidChangePlugins",
		"Kind": "Notification",
		"Shape": "ExtHostChatAgents2",
		"Proxy": "$onDidChangePlugins"
	},
	{
		"Key": "ExtHostChatAgents2$onDidChangeSkills",
		"Kind": "Notification",
		"Shape": "ExtHostChatAgents2",
		"Proxy": "$onDidChangeSkills"
	},
	{
		"Key": "ExtHostChatAgents2$onDidChangeSlashCommands",
		"Kind": "Notification",
		"Shape": "ExtHostChatAgents2",
		"Proxy": "$onDidChangeSlashCommands"
	},
	{
		"Key": "ExtHostChatAgents2$providePromptFiles",
		"Kind": "Request",
		"Shape": "ExtHostChatAgents2",
		"Proxy": "$providePromptFiles"
	},
	{
		"Key": "ExtHostChatProvider$acceptResponseDone",
		"Kind": "Notification",
		"Shape": "ExtHostChatProvider",
		"Proxy": "$acceptResponseDone"
	},
	{
		"Key": "ExtHostChatProvider$acceptResponsePart",
		"Kind": "Notification",
		"Shape": "ExtHostChatProvider",
		"Proxy": "$acceptResponsePart"
	},
	{
		"Key": "ExtHostChatProvider$cancelLanguageModelChatRequest",
		"Kind": "Notification",
		"Shape": "ExtHostChatProvider",
		"Proxy": "$cancelLanguageModelChatRequest"
	},
	{
		"Key": "ExtHostChatProvider$isFileIgnored",
		"Kind": "Request",
		"Shape": "ExtHostChatProvider",
		"Proxy": "$isFileIgnored"
	},
	{
		"Key": "ExtHostChatProvider$onChatModelsChange",
		"Kind": "Notification",
		"Shape": "ExtHostChatProvider",
		"Proxy": "$onChatModelsChange"
	},
	{
		"Key": "ExtHostChatProvider$provideLanguageModelChatInfo",
		"Kind": "Request",
		"Shape": "ExtHostChatProvider",
		"Proxy": "$provideLanguageModelChatInfo"
	},
	{
		"Key": "ExtHostChatProvider$providePromptFiles",
		"Kind": "Request",
		"Shape": "ExtHostChatAgents2",
		"Proxy": "$providePromptFiles"
	},
	{
		"Key": "ExtHostChatProvider$provideTokenLength",
		"Kind": "Request",
		"Shape": "ExtHostChatProvider",
		"Proxy": "$provideTokenLength"
	},
	{
		"Key": "ExtHostChatProvider$startChatRequest",
		"Kind": "Request",
		"Shape": "ExtHostChatProvider",
		"Proxy": "$startChatRequest"
	},
	{
		"Key": "ExtHostChatProvider$updateModelAccesslist",
		"Kind": "Notification",
		"Shape": "ExtHostChatProvider",
		"Proxy": "$updateModelAccesslist"
	},
	{
		"Key": "ExtHostChatSkills$invokeTool",
		"Kind": "Request",
		"Shape": "ExtHostLanguageModelTools",
		"Proxy": "$invokeTool"
	},
	{
		"Key": "ExtHostCommands$ExecuteContributedCommand",
		"Kind": "Request",
		"Shape": "ExtHostCommands",
		"Proxy": "$executeContributedCommand"
	},
	{
		"Key": "ExtHostComments$createCommentThreadTemplate",
		"Kind": "Request",
		"Shape": "ExtHostComments",
		"Proxy": "$createCommentThreadTemplate"
	},
	{
		"Key": "ExtHostComments$deleteCommentThread",
		"Kind": "Notification",
		"Shape": "ExtHostComments",
		"Proxy": "$deleteCommentThread"
	},
	{
		"Key": "ExtHostComments$provideCommentingRanges",
		"Kind": "Request",
		"Shape": "ExtHostComments",
		"Proxy": "$provideCommentingRanges"
	},
	{
		"Key": "ExtHostComments$setActiveComment",
		"Kind": "Request",
		"Shape": "ExtHostComments",
		"Proxy": "$setActiveComment"
	},
	{
		"Key": "ExtHostComments$toggleReaction",
		"Kind": "Request",
		"Shape": "ExtHostComments",
		"Proxy": "$toggleReaction"
	},
	{
		"Key": "ExtHostComments$updateCommentThread",
		"Kind": "Request",
		"Shape": "ExtHostComments",
		"Proxy": "$updateCommentThread"
	},
	{
		"Key": "ExtHostComments$updateCommentThreadTemplate",
		"Kind": "Request",
		"Shape": "ExtHostComments",
		"Proxy": "$updateCommentThreadTemplate"
	},
	{
		"Key": "ExtHostCustomEditors$backup",
		"Kind": "Request",
		"Shape": "ExtHostCustomEditors",
		"Proxy": "$backup"
	},
	{
		"Key": "ExtHostCustomEditors$captureCustomTextEditorViewState",
		"Kind": "Request",
		"Shape": "ExtHostCustomEditors",
		"Proxy": "$captureCustomTextEditorViewState"
	},
	{
		"Key": "ExtHostCustomEditors$createCustomDocument",
		"Kind": "Request",
		"Shape": "ExtHostCustomEditors",
		"Proxy": "$createCustomDocument"
	},
	{
		"Key": "ExtHostCustomEditors$disposeCustomDocument",
		"Kind": "Notification",
		"Shape": "ExtHostCustomEditors",
		"Proxy": "$disposeCustomDocument"
	},
	{
		"Key": "ExtHostCustomEditors$disposeCustomTextEditorNavigation",
		"Kind": "Notification",
		"Shape": "ExtHostCustomEditors",
		"Proxy": "$disposeCustomTextEditorNavigation"
	},
	{
		"Key": "ExtHostCustomEditors$disposeEdits",
		"Kind": "Notification",
		"Shape": "ExtHostCustomEditors",
		"Proxy": "$disposeEdits"
	},
	{
		"Key": "ExtHostCustomEditors$onMoveCustomEditor",
		"Kind": "Notification",
		"Shape": "ExtHostCustomEditors",
		"Proxy": "$onMoveCustomEditor"
	},
	{
		"Key": "ExtHostCustomEditors$onSave",
		"Kind": "Request",
		"Shape": "ExtHostCustomEditors",
		"Proxy": "$onSave"
	},
	{
		"Key": "ExtHostCustomEditors$onSaveAs",
		"Kind": "Request",
		"Shape": "ExtHostCustomEditors",
		"Proxy": "$onSaveAs"
	},
	{
		"Key": "ExtHostCustomEditors$onSaveCustomDocument",
		"Kind": "Request",
		"Shape": "ExtHostCustomEditors",
		"Proxy": "$onSave"
	},
	{
		"Key": "ExtHostCustomEditors$redo",
		"Kind": "Request",
		"Shape": "ExtHostCustomEditors",
		"Proxy": "$redo"
	},
	{
		"Key": "ExtHostCustomEditors$releaseCustomTextEditorViewState",
		"Kind": "Notification",
		"Shape": "ExtHostCustomEditors",
		"Proxy": "$releaseCustomTextEditorViewState"
	},
	{
		"Key": "ExtHostCustomEditors$resolveCustomEditor",
		"Kind": "Notification",
		"Shape": "ExtHostCustomEditors",
		"Proxy": "$resolveCustomEditor"
	},
	{
		"Key": "ExtHostCustomEditors$resolveCustomEditorInlineDiff",
		"Kind": "Request",
		"Shape": "ExtHostCustomEditors",
		"Proxy": "$resolveCustomEditorInlineDiff"
	},
	{
		"Key": "ExtHostCustomEditors$resolveCustomEditorOutline",
		"Kind": "Request",
		"Shape": "ExtHostCustomEditors",
		"Proxy": "$resolveCustomEditorOutline"
	},
	{
		"Key": "ExtHostCustomEditors$resolveCustomEditorSideBySideDiff",
		"Kind": "Request",
		"Shape": "ExtHostCustomEditors",
		"Proxy": "$resolveCustomEditorSideBySideDiff"
	},
	{
		"Key": "ExtHostCustomEditors$resolveCustomTextEditorNavigation",
		"Kind": "Request",
		"Shape": "ExtHostCustomEditors",
		"Proxy": "$resolveCustomTextEditorNavigation"
	},
	{
		"Key": "ExtHostCustomEditors$restoreCustomTextEditorViewState",
		"Kind": "Request",
		"Shape": "ExtHostCustomEditors",
		"Proxy": "$restoreCustomTextEditorViewState"
	},
	{
		"Key": "ExtHostCustomEditors$revealCustomEditorOutlineSymbol",
		"Kind": "Request",
		"Shape": "ExtHostCustomEditors",
		"Proxy": "$revealCustomEditorOutlineSymbol"
	},
	{
		"Key": "ExtHostCustomEditors$revealCustomTextEditorRange",
		"Kind": "Request",
		"Shape": "ExtHostCustomEditors",
		"Proxy": "$revealCustomTextEditorRange"
	},
	{
		"Key": "ExtHostCustomEditors$revert",
		"Kind": "Request",
		"Shape": "ExtHostCustomEditors",
		"Proxy": "$revert"
	},
	{
		"Key": "ExtHostCustomEditors$undo",
		"Kind": "Request",
		"Shape": "ExtHostCustomEditors",
		"Proxy": "$undo"
	},
	{
		"Key": "ExtHostDataChannels$acceptLinkPresentation",
		"Kind": "Notification",
		"Shape": "ExtHostDataChannels",
		"Proxy": "$acceptLinkPresentation"
	},
	{
		"Key": "ExtHostDataChannels$acceptLinkPresentationRules",
		"Kind": "Notification",
		"Shape": "ExtHostDataChannels",
		"Proxy": "$acceptLinkPresentationRules"
	},
	{
		"Key": "ExtHostDataChannels$createLinkPresentationWatcher",
		"Kind": "Request",
		"Shape": "ExtHostDataChannels",
		"Proxy": "$createLinkPresentationWatcher"
	},
	{
		"Key": "ExtHostDataChannels$disposeLinkPresentationWatcher",
		"Kind": "Notification",
		"Shape": "ExtHostDataChannels",
		"Proxy": "$disposeLinkPresentationWatcher"
	},
	{
		"Key": "ExtHostDataChannels$onDidReceiveData",
		"Kind": "Notification",
		"Shape": "ExtHostDataChannels",
		"Proxy": "$onDidReceiveData"
	},
	{
		"Key": "ExtHostDebug$createDebugAdapterDescriptor",
		"Kind": "Request",
		"Shape": "ExtHostDebugService",
		"Proxy": "$provideDebugAdapter"
	},
	{
		"Key": "ExtHostDebug$onDidChangeActiveDebugSession",
		"Kind": "Notification",
		"Shape": "ExtHostDebugService",
		"Proxy": "$acceptDebugSessionActiveChanged"
	},
	{
		"Key": "ExtHostDebug$onDidReceiveDebugSessionCustomEvent",
		"Kind": "Notification",
		"Shape": "ExtHostDebugService",
		"Proxy": "$acceptDebugSessionCustomEvent"
	},
	{
		"Key": "ExtHostDebug$onDidStartDebugSession",
		"Kind": "Notification",
		"Shape": "ExtHostDebugService",
		"Proxy": "$acceptDebugSessionStarted"
	},
	{
		"Key": "ExtHostDebug$onDidTerminateDebugSession",
		"Kind": "Notification",
		"Shape": "ExtHostDebugService",
		"Proxy": "$acceptDebugSessionTerminated"
	},
	{
		"Key": "ExtHostDebug$provideDebugConfigurations",
		"Kind": "Request",
		"Shape": "ExtHostDebugService",
		"Proxy": "$provideDebugConfigurations"
	},
	{
		"Key": "ExtHostDebug$resolveDebugConfiguration",
		"Kind": "Request",
		"Shape": "ExtHostDebugService",
		"Proxy": "$resolveDebugConfiguration"
	},
	{
		"Key": "ExtHostDebug$resolveDebugConfigurationWithSubstitutedVariables",
		"Kind": "Request",
		"Shape": "ExtHostDebugService",
		"Proxy": "$resolveDebugConfigurationWithSubstitutedVariables"
	},
	{
		"Key": "ExtHostDebug$sendDAMessage",
		"Kind": "Notification",
		"Shape": "ExtHostDebugService",
		"Proxy": "$sendDAMessage"
	},
	{
		"Key": "ExtHostDebug$sendDAPRequest",
		"Kind": "Request",
		"Shape": "ExtHostDebugService",
		"Proxy": "$sendDAMessage"
	},
	{
		"Key": "ExtHostDebug$startDASession",
		"Kind": "Request",
		"Shape": "ExtHostDebugService",
		"Proxy": "$startDASession"
	},
	{
		"Key": "ExtHostDebug$stopDASession",
		"Kind": "Request",
		"Shape": "ExtHostDebugService",
		"Proxy": "$stopDASession"
	},
	{
		"Key": "ExtHostDebug$substituteVariables",
		"Kind": "Request",
		"Shape": "ExtHostDebugService",
		"Proxy": "$substituteVariables"
	},
	{
		"Key": "ExtHostDebugService$acceptBreakpointsDelta",
		"Kind": "Notification",
		"Shape": "ExtHostDebugService",
		"Proxy": "$acceptBreakpointsDelta"
	},
	{
		"Key": "ExtHostDebugService$acceptDebugSessionActiveChanged",
		"Kind": "Notification",
		"Shape": "ExtHostDebugService",
		"Proxy": "$acceptDebugSessionActiveChanged"
	},
	{
		"Key": "ExtHostDebugService$acceptDebugSessionCustomEvent",
		"Kind": "Notification",
		"Shape": "ExtHostDebugService",
		"Proxy": "$acceptDebugSessionCustomEvent"
	},
	{
		"Key": "ExtHostDebugService$acceptDebugSessionNameChanged",
		"Kind": "Notification",
		"Shape": "ExtHostDebugService",
		"Proxy": "$acceptDebugSessionNameChanged"
	},
	{
		"Key": "ExtHostDebugService$acceptDebugSessionStarted",
		"Kind": "Notification",
		"Shape": "ExtHostDebugService",
		"Proxy": "$acceptDebugSessionStarted"
	},
	{
		"Key": "ExtHostDebugService$acceptDebugSessionStarted",
		"Kind": "Request",
		"Shape": "ExtHostDebugService",
		"Proxy": "$acceptDebugSessionStarted"
	},
	{
		"Key": "ExtHostDebugService$acceptDebugSessionTerminated",
		"Kind": "Notification",
		"Shape": "ExtHostDebugService",
		"Proxy": "$acceptDebugSessionTerminated"
	},
	{
		"Key": "ExtHostDebugService$acceptDebugSessionTerminated",
		"Kind": "Request",
		"Shape": "ExtHostDebugService",
		"Proxy": "$acceptDebugSessionTerminated"
	},
	{
		"Key": "ExtHostDebugService$acceptStackFrameFocus",
		"Kind": "Notification",
		"Shape": "ExtHostDebugService",
		"Proxy": "$acceptStackFrameFocus"
	},
	{
		"Key": "ExtHostDebugService$acceptStackFrameFocus",
		"Kind": "Request",
		"Shape": "ExtHostDebugService",
		"Proxy": "$acceptStackFrameFocus"
	},
	{
		"Key": "ExtHostDebugService$disposeDebugVisualizers",
		"Kind": "Notification",
		"Shape": "ExtHostDebugService",
		"Proxy": "$disposeDebugVisualizers"
	},
	{
		"Key": "ExtHostDebugService$disposeVisualizedTree",
		"Kind": "Notification",
		"Shape": "ExtHostDebugService",
		"Proxy": "$disposeVisualizedTree"
	},
	{
		"Key": "ExtHostDebugService$editVisualizerTreeItem",
		"Kind": "Request",
		"Shape": "ExtHostDebugService",
		"Proxy": "$editVisualizerTreeItem"
	},
	{
		"Key": "ExtHostDebugService$executeDebugVisualizerCommand",
		"Kind": "Notification",
		"Shape": "ExtHostDebugService",
		"Proxy": "$executeDebugVisualizerCommand"
	},
	{
		"Key": "ExtHostDebugService$getVisualizerTreeItem",
		"Kind": "Request",
		"Shape": "ExtHostDebugService",
		"Proxy": "$getVisualizerTreeItem"
	},
	{
		"Key": "ExtHostDebugService$getVisualizerTreeItemChildren",
		"Kind": "Request",
		"Shape": "ExtHostDebugService",
		"Proxy": "$getVisualizerTreeItemChildren"
	},
	{
		"Key": "ExtHostDebugService$provideDebugAdapter",
		"Kind": "Request",
		"Shape": "ExtHostDebugService",
		"Proxy": "$provideDebugAdapter"
	},
	{
		"Key": "ExtHostDebugService$provideDebugConfigurations",
		"Kind": "Request",
		"Shape": "ExtHostDebugService",
		"Proxy": "$provideDebugConfigurations"
	},
	{
		"Key": "ExtHostDebugService$provideDebugVisualizers",
		"Kind": "Request",
		"Shape": "ExtHostDebugService",
		"Proxy": "$provideDebugVisualizers"
	},
	{
		"Key": "ExtHostDebugService$resolveDebugConfiguration",
		"Kind": "Request",
		"Shape": "ExtHostDebugService",
		"Proxy": "$resolveDebugConfiguration"
	},
	{
		"Key": "ExtHostDebugService$resolveDebugConfigurationWithSubstitutedVariables",
		"Kind": "Request",
		"Shape": "ExtHostDebugService",
		"Proxy": "$resolveDebugConfigurationWithSubstitutedVariables"
	},
	{
		"Key": "ExtHostDebugService$resolveDebugVisualizer",
		"Kind": "Request",
		"Shape": "ExtHostDebugService",
		"Proxy": "$resolveDebugVisualizer"
	},
	{
		"Key": "ExtHostDebugService$sendDAMessage",
		"Kind": "Notification",
		"Shape": "ExtHostDebugService",
		"Proxy": "$sendDAMessage"
	},
	{
		"Key": "ExtHostDebugService$sendDAMessage",
		"Kind": "Request",
		"Shape": "ExtHostDebugService",
		"Proxy": "$sendDAMessage"
	},
	{
		"Key": "ExtHostDebugService$startDASession",
		"Kind": "Request",
		"Shape": "ExtHostDebugService",
		"Proxy": "$startDASession"
	},
	{
		"Key": "ExtHostDebugService$stopDASession",
		"Kind": "Request",
		"Shape": "ExtHostDebugService",
		"Proxy": "$stopDASession"
	},
	{
		"Key": "ExtHostDebugService$substituteVariables",
		"Kind": "Request",
		"Shape": "ExtHostDebugService",
		"Proxy": "$substituteVariables"
	},
	{
		"Key": "ExtHostDocumentContentProviders$provideTextDocumentContent",
		"Kind": "Request",
		"Shape": "ExtHostDocumentContentProviders",
		"Proxy": "$provideTextDocumentContent"
	},
	{
		"Key": "ExtHostDocuments$acceptDirtyStateChanged",
		"Kind": "Notification",
		"Shape": "ExtHostDocuments",
		"Proxy": "$acceptDirtyStateChanged"
	},
	{
		"Key": "ExtHostDocuments$acceptEncodingChanged",
		"Kind": "Notification",
		"Shape": "ExtHostDocuments",
		"Proxy": "$acceptEncodingChanged"
	},
	{
		"Key": "ExtHostDocuments$acceptModelLanguageChanged",
		"Kind": "Notification",
		"Shape": "ExtHostDocuments",
		"Proxy": "$acceptModelLanguageChanged"
	},
	{
		"Key": "ExtHostDocuments$acceptReadonlyStateChanged",
		"Kind": "Notification",
		"Shape": "ExtHostDocuments",
		"Proxy": "$acceptReadonlyStateChanged"
	},
	{
		"Key": "ExtHostDocumentsAndEditors$acceptDocumentsAndEditorsDelta",
		"Kind": "Notification",
		"Shape": "ExtHostDocumentsAndEditors",
		"Proxy": "$acceptDocumentsAndEditorsDelta"
	},
	{
		"Key": "ExtHostEditorInsets$onDidDispose",
		"Kind": "Notification",
		"Shape": "ExtHostEditorInsets",
		"Proxy": "$onDidDispose"
	},
	{
		"Key": "ExtHostEditorInsets$onDidReceiveMessage",
		"Kind": "Notification",
		"Shape": "ExtHostEditorInsets",
		"Proxy": "$onDidReceiveMessage"
	},
	{
		"Key": "ExtHostEditorTabs$acceptEditorTabModel",
		"Kind": "Notification",
		"Shape": "ExtHostEditorTabs",
		"Proxy": "$acceptEditorTabModel"
	},
	{
		"Key": "ExtHostEditorTabs$acceptTabGroupUpdate",
		"Kind": "Notification",
		"Shape": "ExtHostEditorTabs",
		"Proxy": "$acceptTabGroupUpdate"
	},
	{
		"Key": "ExtHostEditorTabs$acceptTabOperation",
		"Kind": "Notification",
		"Shape": "ExtHostEditorTabs",
		"Proxy": "$acceptTabOperation"
	},
	{
		"Key": "ExtHostEditors$acceptEditorDiffInformation",
		"Kind": "Notification",
		"Shape": "ExtHostEditors",
		"Proxy": "$acceptEditorDiffInformation"
	},
	{
		"Key": "ExtHostEditors$acceptEditorPositionData",
		"Kind": "Notification",
		"Shape": "ExtHostEditors",
		"Proxy": "$acceptEditorPositionData"
	},
	{
		"Key": "ExtHostEditors$acceptEditorPropertiesChanged",
		"Kind": "Notification",
		"Shape": "ExtHostEditors",
		"Proxy": "$acceptEditorPropertiesChanged"
	},
	{
		"Key": "ExtHostEditors$acceptEditorVisibleRangesChanged",
		"Kind": "Notification",
		"Shape": "ExtHostEditors",
		"Proxy": "$acceptEditorPropertiesChanged"
	},
	{
		"Key": "ExtHostEmbeddings$acceptEmbeddingModels",
		"Kind": "Notification",
		"Shape": "ExtHostEmbeddings",
		"Proxy": "$acceptEmbeddingModels"
	},
	{
		"Key": "ExtHostEmbeddings$provideEmbeddings",
		"Kind": "Request",
		"Shape": "ExtHostEmbeddings",
		"Proxy": "$provideEmbeddings"
	},
	{
		"Key": "ExtHostFileSystemEventService$onWillRunFileOperation",
		"Kind": "Request",
		"Shape": "ExtHostFileSystemEventService",
		"Proxy": "$onWillRunFileOperation"
	},
	{
		"Key": "ExtHostLanguageFeatures$acceptInlineCompletionsUnificationState",
		"Kind": "Notification",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$acceptInlineCompletionsUnificationState"
	},
	{
		"Key": "ExtHostLanguageFeatures$setWordDefinitions",
		"Kind": "Notification",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$setWordDefinitions"
	},
	{
		"Key": "ExtHostLanguageFeatures$supportsAutomaticNewSymbolNamesTriggerKind",
		"Kind": "Request",
		"Shape": "ExtHostLanguageFeatures",
		"Proxy": "$supportsAutomaticNewSymbolNamesTriggerKind"
	},
	{
		"Key": "ExtHostLanguageModelTools$countTokensForInvocation",
		"Kind": "Request",
		"Shape": "ExtHostLanguageModelTools",
		"Proxy": "$countTokensForInvocation"
	},
	{
		"Key": "ExtHostLanguageModelTools$handleToolStream",
		"Kind": "Request",
		"Shape": "ExtHostLanguageModelTools",
		"Proxy": "$handleToolStream"
	},
	{
		"Key": "ExtHostLanguageModelTools$invokeTool",
		"Kind": "Request",
		"Shape": "ExtHostLanguageModelTools",
		"Proxy": "$invokeTool"
	},
	{
		"Key": "ExtHostLanguageModelTools$onDidChangeTools",
		"Kind": "Notification",
		"Shape": "ExtHostLanguageModelTools",
		"Proxy": "$onDidChangeTools"
	},
	{
		"Key": "ExtHostLanguageModelTools$prepareToolInvocation",
		"Kind": "Request",
		"Shape": "ExtHostLanguageModelTools",
		"Proxy": "$prepareToolInvocation"
	},
	{
		"Key": "ExtHostLanguages$acceptLanguageIds",
		"Kind": "Notification",
		"Shape": "ExtHostLanguages",
		"Proxy": "$acceptLanguageIds"
	},
	{
		"Key": "ExtHostLanguages$acceptSyntaxHighlightingThemeChanged",
		"Kind": "Notification",
		"Shape": "ExtHostLanguages",
		"Proxy": "$acceptSyntaxHighlightingThemeChanged"
	},
	{
		"Key": "ExtHostLogLevelServiceShape$setLogLevel",
		"Kind": "Notification",
		"Shape": "ExtHostLogLevelServiceShape",
		"Proxy": "$setLogLevel"
	},
	{
		"Key": "ExtHostLoggerService$setLogLevel",
		"Kind": "Notification",
		"Shape": "ExtHostLogLevelServiceShape",
		"Proxy": "$setLogLevel"
	},
	{
		"Key": "ExtHostMcp$expandEnvironmentVariables",
		"Kind": "Request",
		"Shape": "ExtHostMcp",
		"Proxy": "$expandEnvironmentVariables"
	},
	{
		"Key": "ExtHostMcp$onDidChangeMcpServerDefinitions",
		"Kind": "Notification",
		"Shape": "ExtHostMcp",
		"Proxy": "$onDidChangeMcpServerDefinitions"
	},
	{
		"Key": "ExtHostMcp$resolveMcpLaunch",
		"Kind": "Request",
		"Shape": "ExtHostMcp",
		"Proxy": "$resolveMcpLaunch"
	},
	{
		"Key": "ExtHostMcp$resolveMcpPolicyVariables",
		"Kind": "Request",
		"Shape": "ExtHostMcp",
		"Proxy": "$resolveMcpPolicyVariables"
	},
	{
		"Key": "ExtHostMcp$sendMessage",
		"Kind": "Notification",
		"Shape": "ExtHostMcp",
		"Proxy": "$sendMessage"
	},
	{
		"Key": "ExtHostMcp$startMcp",
		"Kind": "Notification",
		"Shape": "ExtHostMcp",
		"Proxy": "$startMcp"
	},
	{
		"Key": "ExtHostMcp$stopMcp",
		"Kind": "Notification",
		"Shape": "ExtHostMcp",
		"Proxy": "$stopMcp"
	},
	{
		"Key": "ExtHostMcp$substituteVariables",
		"Kind": "Request",
		"Shape": "ExtHostMcp",
		"Proxy": "$substituteVariables"
	},
	{
		"Key": "ExtHostMcp$waitForInitialCollectionProviders",
		"Kind": "Request",
		"Shape": "ExtHostMcp",
		"Proxy": "$waitForInitialCollectionProviders"
	},
	{
		"Key": "ExtHostNotebook$acceptDocumentAndEditorsDelta",
		"Kind": "Notification",
		"Shape": "ExtHostNotebook",
		"Proxy": "$acceptDocumentAndEditorsDelta"
	},
	{
		"Key": "ExtHostNotebook$dataToNotebook",
		"Kind": "Request",
		"Shape": "ExtHostNotebook",
		"Proxy": "$dataToNotebook"
	},
	{
		"Key": "ExtHostNotebook$notebookToData",
		"Kind": "Request",
		"Shape": "ExtHostNotebook",
		"Proxy": "$notebookToData"
	},
	{
		"Key": "ExtHostNotebook$provideNotebookCellStatusBarItems",
		"Kind": "Request",
		"Shape": "ExtHostNotebook",
		"Proxy": "$provideNotebookCellStatusBarItems"
	},
	{
		"Key": "ExtHostNotebook$releaseNotebookCellStatusBarItems",
		"Kind": "Notification",
		"Shape": "ExtHostNotebook",
		"Proxy": "$releaseNotebookCellStatusBarItems"
	},
	{
		"Key": "ExtHostNotebook$saveNotebook",
		"Kind": "Request",
		"Shape": "ExtHostNotebook",
		"Proxy": "$saveNotebook"
	},
	{
		"Key": "ExtHostNotebook$searchInNotebooks",
		"Kind": "Request",
		"Shape": "ExtHostNotebook",
		"Proxy": "$searchInNotebooks"
	},
	{
		"Key": "ExtHostNotebookDocuments$acceptDirtyStateChanged",
		"Kind": "Notification",
		"Shape": "ExtHostNotebookDocuments",
		"Proxy": "$acceptDirtyStateChanged"
	},
	{
		"Key": "ExtHostNotebookDocuments$acceptModelChanged",
		"Kind": "Notification",
		"Shape": "ExtHostNotebookDocuments",
		"Proxy": "$acceptModelChanged"
	},
	{
		"Key": "ExtHostNotebookDocuments$acceptModelSaved",
		"Kind": "Notification",
		"Shape": "ExtHostNotebookDocuments",
		"Proxy": "$acceptModelSaved"
	},
	{
		"Key": "ExtHostNotebookEditors$acceptEditorPropertiesChanged",
		"Kind": "Notification",
		"Shape": "ExtHostNotebookEditors",
		"Proxy": "$acceptEditorPropertiesChanged"
	},
	{
		"Key": "ExtHostNotebookEditors$acceptEditorViewColumns",
		"Kind": "Notification",
		"Shape": "ExtHostNotebookEditors",
		"Proxy": "$acceptEditorViewColumns"
	},
	{
		"Key": "ExtHostNotebookKernels$acceptKernelMessageFromRenderer",
		"Kind": "Notification",
		"Shape": "ExtHostNotebookKernels",
		"Proxy": "$acceptKernelMessageFromRenderer"
	},
	{
		"Key": "ExtHostNotebookKernels$acceptNotebookAssociation",
		"Kind": "Notification",
		"Shape": "ExtHostNotebookKernels",
		"Proxy": "$acceptNotebookAssociation"
	},
	{
		"Key": "ExtHostNotebookKernels$cancelCells",
		"Kind": "Request",
		"Shape": "ExtHostNotebookKernels",
		"Proxy": "$cancelCells"
	},
	{
		"Key": "ExtHostNotebookKernels$executeCells",
		"Kind": "Request",
		"Shape": "ExtHostNotebookKernels",
		"Proxy": "$executeCells"
	},
	{
		"Key": "ExtHostNotebookKernels$provideKernelSourceActions",
		"Kind": "Request",
		"Shape": "ExtHostNotebookKernels",
		"Proxy": "$provideKernelSourceActions"
	},
	{
		"Key": "ExtHostNotebookKernels$provideVariables",
		"Kind": "Request",
		"Shape": "ExtHostNotebookKernels",
		"Proxy": "$provideVariables"
	},
	{
		"Key": "ExtHostNotebookRenderers$postRendererMessage",
		"Kind": "Notification",
		"Shape": "ExtHostNotebookRenderers",
		"Proxy": "$postRendererMessage"
	},
	{
		"Key": "ExtHostOutputService$setVisibleChannel",
		"Kind": "Notification",
		"Shape": "ExtHostOutputService",
		"Proxy": "$setVisibleChannel"
	},
	{
		"Key": "ExtHostPower$onDidChangeOnBatteryPower",
		"Kind": "Notification",
		"Shape": "ExtHostPower",
		"Proxy": "$onDidChangeOnBatteryPower"
	},
	{
		"Key": "ExtHostPower$onDidChangeSpeedLimit",
		"Kind": "Notification",
		"Shape": "ExtHostPower",
		"Proxy": "$onDidChangeSpeedLimit"
	},
	{
		"Key": "ExtHostPower$onDidChangeThermalState",
		"Kind": "Notification",
		"Shape": "ExtHostPower",
		"Proxy": "$onDidChangeThermalState"
	},
	{
		"Key": "ExtHostPower$onDidLockScreen",
		"Kind": "Notification",
		"Shape": "ExtHostPower",
		"Proxy": "$onDidLockScreen"
	},
	{
		"Key": "ExtHostPower$onDidResume",
		"Kind": "Notification",
		"Shape": "ExtHostPower",
		"Proxy": "$onDidResume"
	},
	{
		"Key": "ExtHostPower$onDidSuspend",
		"Kind": "Notification",
		"Shape": "ExtHostPower",
		"Proxy": "$onDidSuspend"
	},
	{
		"Key": "ExtHostPower$onDidUnlockScreen",
		"Kind": "Notification",
		"Shape": "ExtHostPower",
		"Proxy": "$onDidUnlockScreen"
	},
	{
		"Key": "ExtHostPower$onWillShutdown",
		"Kind": "Notification",
		"Shape": "ExtHostPower",
		"Proxy": "$onWillShutdown"
	},
	{
		"Key": "ExtHostProfileContentHandlers$readProfile",
		"Kind": "Request",
		"Shape": "ExtHostProfileContentHandlers",
		"Proxy": "$readProfile"
	},
	{
		"Key": "ExtHostProfileContentHandlers$saveProfile",
		"Kind": "Request",
		"Shape": "ExtHostProfileContentHandlers",
		"Proxy": "$saveProfile"
	},
	{
		"Key": "ExtHostQuickDiff$acceptSourceControlDiffInformation",
		"Kind": "Notification",
		"Shape": "ExtHostQuickDiff",
		"Proxy": "$acceptSourceControlDiffInformation"
	},
	{
		"Key": "ExtHostQuickDiff$provideOriginalResource",
		"Kind": "Request",
		"Shape": "ExtHostQuickDiff",
		"Proxy": "$provideOriginalResource"
	},
	{
		"Key": "ExtHostSCM$executeResourceCommand",
		"Kind": "Request",
		"Shape": "ExtHostSCM",
		"Proxy": "$executeResourceCommand"
	},
	{
		"Key": "ExtHostSCM$onInputBoxValueChange",
		"Kind": "Notification",
		"Shape": "ExtHostSCM",
		"Proxy": "$onInputBoxValueChange"
	},
	{
		"Key": "ExtHostSCM$provideHistoryItemChanges",
		"Kind": "Request",
		"Shape": "ExtHostSCM",
		"Proxy": "$provideHistoryItemChanges"
	},
	{
		"Key": "ExtHostSCM$provideHistoryItemRefs",
		"Kind": "Request",
		"Shape": "ExtHostSCM",
		"Proxy": "$provideHistoryItemRefs"
	},
	{
		"Key": "ExtHostSCM$provideOriginalResource",
		"Kind": "Request",
		"Shape": "ExtHostSCM",
		"Proxy": "$provideOriginalResource"
	},
	{
		"Key": "ExtHostSCM$provideSecondaryOriginalResource",
		"Kind": "Request",
		"Shape": "ExtHostSCM",
		"Proxy": "$provideSecondaryOriginalResource"
	},
	{
		"Key": "ExtHostSCM$resolveHistoryItem",
		"Kind": "Request",
		"Shape": "ExtHostSCM",
		"Proxy": "$resolveHistoryItem"
	},
	{
		"Key": "ExtHostSCM$resolveHistoryItemChangeRangeChatContext",
		"Kind": "Request",
		"Shape": "ExtHostSCM",
		"Proxy": "$resolveHistoryItemChangeRangeChatContext"
	},
	{
		"Key": "ExtHostSCM$resolveHistoryItemChatContext",
		"Kind": "Request",
		"Shape": "ExtHostSCM",
		"Proxy": "$resolveHistoryItemChatContext"
	},
	{
		"Key": "ExtHostSCM$resolveHistoryItemRefsCommonAncestor",
		"Kind": "Request",
		"Shape": "ExtHostSCM",
		"Proxy": "$resolveHistoryItemRefsCommonAncestor"
	},
	{
		"Key": "ExtHostSCM$setSelectedSourceControl",
		"Kind": "Notification",
		"Shape": "ExtHostSCM",
		"Proxy": "$setSelectedSourceControl"
	},
	{
		"Key": "ExtHostSecretState$onDidChangePassword",
		"Kind": "Notification",
		"Shape": "ExtHostSecretState",
		"Proxy": "$onDidChangePassword"
	},
	{
		"Key": "ExtHostShare$provideShare",
		"Kind": "Request",
		"Shape": "ExtHostShare",
		"Proxy": "$provideShare"
	},
	{
		"Key": "ExtHostStatusBar$ProvideStatusbarTooltip",
		"Kind": "Request",
		"Shape": "ExtHostStatusBar",
		"Proxy": "$provideTooltip"
	},
	{
		"Key": "ExtHostStatusBar$acceptStaticEntries",
		"Kind": "Notification",
		"Shape": "ExtHostStatusBar",
		"Proxy": "$acceptStaticEntries"
	},
	{
		"Key": "ExtHostStorage$acceptValue",
		"Kind": "Notification",
		"Shape": "ExtHostStorage",
		"Proxy": "$acceptValue"
	},
	{
		"Key": "ExtHostTask$OnDidEndTask",
		"Kind": "Notification",
		"Shape": "ExtHostTask",
		"Proxy": "$OnDidEndTask"
	},
	{
		"Key": "ExtHostTask$executeTask",
		"Kind": "Request",
		"Shape": "ExtHostTask",
		"Proxy": "$onDidStartTask"
	},
	{
		"Key": "ExtHostTask$fetchTasks",
		"Kind": "Request",
		"Shape": "ExtHostTask",
		"Proxy": "$provideTasks"
	},
	{
		"Key": "ExtHostTask$findExecutable",
		"Kind": "Request",
		"Shape": "ExtHostTask",
		"Proxy": "$findExecutable"
	},
	{
		"Key": "ExtHostTask$getTaskExecution",
		"Kind": "Request",
		"Shape": "ExtHostTask",
		"Proxy": "$provideTasks"
	},
	{
		"Key": "ExtHostTask$jsonTasksSupported",
		"Kind": "Request",
		"Shape": "ExtHostTask",
		"Proxy": "$jsonTasksSupported"
	},
	{
		"Key": "ExtHostTask$onDidEndTask",
		"Kind": "Notification",
		"Shape": "ExtHostTask",
		"Proxy": "$OnDidEndTask"
	},
	{
		"Key": "ExtHostTask$onDidEndTaskProblemMatchers",
		"Kind": "Notification",
		"Shape": "ExtHostTask",
		"Proxy": "$onDidEndTaskProblemMatchers"
	},
	{
		"Key": "ExtHostTask$onDidEndTaskProcess",
		"Kind": "Notification",
		"Shape": "ExtHostTask",
		"Proxy": "$onDidEndTaskProcess"
	},
	{
		"Key": "ExtHostTask$onDidStartTask",
		"Kind": "Notification",
		"Shape": "ExtHostTask",
		"Proxy": "$onDidStartTask"
	},
	{
		"Key": "ExtHostTask$onDidStartTaskProblemMatchers",
		"Kind": "Notification",
		"Shape": "ExtHostTask",
		"Proxy": "$onDidStartTaskProblemMatchers"
	},
	{
		"Key": "ExtHostTask$onDidStartTaskProcess",
		"Kind": "Notification",
		"Shape": "ExtHostTask",
		"Proxy": "$onDidStartTaskProcess"
	},
	{
		"Key": "ExtHostTask$onWillStartTask",
		"Kind": "Notification",
		"Shape": "ExtHostTask",
		"Proxy": "$onWillStartTask"
	},
	{
		"Key": "ExtHostTask$provideTasks",
		"Kind": "Request",
		"Shape": "ExtHostTask",
		"Proxy": "$provideTasks"
	},
	{
		"Key": "ExtHostTask$resolveTask",
		"Kind": "Request",
		"Shape": "ExtHostTask",
		"Proxy": "$resolveTask"
	},
	{
		"Key": "ExtHostTask$resolveVariables",
		"Kind": "Request",
		"Shape": "ExtHostTask",
		"Proxy": "$resolveVariables"
	},
	{
		"Key": "ExtHostTask$terminateTask",
		"Kind": "Request",
		"Shape": "ExtHostTask",
		"Proxy": "$OnDidEndTask"
	},
	{
		"Key": "ExtHostTaskService$OnDidEndTask",
		"Kind": "Notification",
		"Shape": "ExtHostTask",
		"Proxy": "$OnDidEndTask"
	},
	{
		"Key": "ExtHostTaskService$executeTask",
		"Kind": "Request",
		"Shape": "ExtHostTask",
		"Proxy": "$onDidStartTask"
	},
	{
		"Key": "ExtHostTaskService$fetchTasks",
		"Kind": "Request",
		"Shape": "ExtHostTask",
		"Proxy": "$provideTasks"
	},
	{
		"Key": "ExtHostTaskService$findExecutable",
		"Kind": "Request",
		"Shape": "ExtHostTask",
		"Proxy": "$findExecutable"
	},
	{
		"Key": "ExtHostTaskService$getTaskExecution",
		"Kind": "Request",
		"Shape": "ExtHostTask",
		"Proxy": "$provideTasks"
	},
	{
		"Key": "ExtHostTaskService$jsonTasksSupported",
		"Kind": "Request",
		"Shape": "ExtHostTask",
		"Proxy": "$jsonTasksSupported"
	},
	{
		"Key": "ExtHostTaskService$onDidEndTask",
		"Kind": "Notification",
		"Shape": "ExtHostTask",
		"Proxy": "$OnDidEndTask"
	},
	{
		"Key": "ExtHostTaskService$onDidEndTaskProblemMatchers",
		"Kind": "Notification",
		"Shape": "ExtHostTask",
		"Proxy": "$onDidEndTaskProblemMatchers"
	},
	{
		"Key": "ExtHostTaskService$onDidEndTaskProcess",
		"Kind": "Notification",
		"Shape": "ExtHostTask",
		"Proxy": "$onDidEndTaskProcess"
	},
	{
		"Key": "ExtHostTaskService$onDidStartTask",
		"Kind": "Notification",
		"Shape": "ExtHostTask",
		"Proxy": "$onDidStartTask"
	},
	{
		"Key": "ExtHostTaskService$onDidStartTaskProblemMatchers",
		"Kind": "Notification",
		"Shape": "ExtHostTask",
		"Proxy": "$onDidStartTaskProblemMatchers"
	},
	{
		"Key": "ExtHostTaskService$onDidStartTaskProcess",
		"Kind": "Notification",
		"Shape": "ExtHostTask",
		"Proxy": "$onDidStartTaskProcess"
	},
	{
		"Key": "ExtHostTaskService$onWillStartTask",
		"Kind": "Notification",
		"Shape": "ExtHostTask",
		"Proxy": "$onWillStartTask"
	},
	{
		"Key": "ExtHostTaskService$resolveTask",
		"Kind": "Request",
		"Shape": "ExtHostTask",
		"Proxy": "$resolveTask"
	},
	{
		"Key": "ExtHostTaskService$resolveVariables",
		"Kind": "Request",
		"Shape": "ExtHostTask",
		"Proxy": "$resolveVariables"
	},
	{
		"Key": "ExtHostTaskService$terminateTask",
		"Kind": "Request",
		"Shape": "ExtHostTask",
		"Proxy": "$OnDidEndTask"
	},
	{
		"Key": "ExtHostTelemetry$initializeTelemetryLevel",
		"Kind": "Notification",
		"Shape": "ExtHostTelemetry",
		"Proxy": "$initializeTelemetryLevel"
	},
	{
		"Key": "ExtHostTelemetry$onDidChangeTelemetryLevel",
		"Kind": "Notification",
		"Shape": "ExtHostTelemetry",
		"Proxy": "$onDidChangeTelemetryLevel"
	},
	{
		"Key": "ExtHostTerminalService$acceptActiveTerminalChanged",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$acceptActiveTerminalChanged"
	},
	{
		"Key": "ExtHostTerminalService$acceptDefaultProfile",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$acceptDefaultProfile"
	},
	{
		"Key": "ExtHostTerminalService$acceptDidExecuteCommand",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$acceptDidExecuteCommand"
	},
	{
		"Key": "ExtHostTerminalService$acceptProcessAckDataEvent",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$acceptProcessAckDataEvent"
	},
	{
		"Key": "ExtHostTerminalService$acceptProcessInput",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$acceptProcessInput"
	},
	{
		"Key": "ExtHostTerminalService$acceptProcessRequestCwd",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$acceptProcessRequestCwd"
	},
	{
		"Key": "ExtHostTerminalService$acceptProcessRequestInitialCwd",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$acceptProcessRequestInitialCwd"
	},
	{
		"Key": "ExtHostTerminalService$acceptProcessRequestLatency",
		"Kind": "Request",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$acceptProcessRequestLatency"
	},
	{
		"Key": "ExtHostTerminalService$acceptProcessResize",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$acceptProcessResize"
	},
	{
		"Key": "ExtHostTerminalService$acceptProcessShutdown",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$acceptProcessShutdown"
	},
	{
		"Key": "ExtHostTerminalService$acceptTerminalClosed",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$acceptTerminalClosed"
	},
	{
		"Key": "ExtHostTerminalService$acceptTerminalDimensions",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$acceptTerminalDimensions"
	},
	{
		"Key": "ExtHostTerminalService$acceptTerminalInteraction",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$acceptTerminalInteraction"
	},
	{
		"Key": "ExtHostTerminalService$acceptTerminalMaximumDimensions",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$acceptTerminalMaximumDimensions"
	},
	{
		"Key": "ExtHostTerminalService$acceptTerminalOpened",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$acceptTerminalOpened"
	},
	{
		"Key": "ExtHostTerminalService$acceptTerminalProcessData",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$acceptTerminalProcessData"
	},
	{
		"Key": "ExtHostTerminalService$acceptTerminalProcessId",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$acceptTerminalProcessId"
	},
	{
		"Key": "ExtHostTerminalService$acceptTerminalSelection",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$acceptTerminalSelection"
	},
	{
		"Key": "ExtHostTerminalService$acceptTerminalShellType",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$acceptTerminalShellType"
	},
	{
		"Key": "ExtHostTerminalService$acceptTerminalTitleChange",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$acceptTerminalTitleChange"
	},
	{
		"Key": "ExtHostTerminalService$activateLink",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$activateLink"
	},
	{
		"Key": "ExtHostTerminalService$createContributedProfileTerminal",
		"Kind": "Request",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$createContributedProfileTerminal"
	},
	{
		"Key": "ExtHostTerminalService$initEnvironmentVariableCollections",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$initEnvironmentVariableCollections"
	},
	{
		"Key": "ExtHostTerminalService$provideLinks",
		"Kind": "Request",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$provideLinks"
	},
	{
		"Key": "ExtHostTerminalService$provideTerminalCompletions",
		"Kind": "Request",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$provideTerminalCompletions"
	},
	{
		"Key": "ExtHostTerminalService$provideTerminalQuickFixes",
		"Kind": "Request",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$provideTerminalQuickFixes"
	},
	{
		"Key": "ExtHostTerminalService$startExtensionTerminal",
		"Kind": "Request",
		"Shape": "ExtHostTerminalService",
		"Proxy": "$startExtensionTerminal"
	},
	{
		"Key": "ExtHostTerminalShellIntegration$closeTerminal",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalShellIntegration",
		"Proxy": "$closeTerminal"
	},
	{
		"Key": "ExtHostTerminalShellIntegration$cwdChange",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalShellIntegration",
		"Proxy": "$cwdChange"
	},
	{
		"Key": "ExtHostTerminalShellIntegration$shellEnvChange",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalShellIntegration",
		"Proxy": "$shellEnvChange"
	},
	{
		"Key": "ExtHostTerminalShellIntegration$shellExecutionData",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalShellIntegration",
		"Proxy": "$shellExecutionData"
	},
	{
		"Key": "ExtHostTerminalShellIntegration$shellExecutionEnd",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalShellIntegration",
		"Proxy": "$shellExecutionEnd"
	},
	{
		"Key": "ExtHostTerminalShellIntegration$shellExecutionStart",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalShellIntegration",
		"Proxy": "$shellExecutionStart"
	},
	{
		"Key": "ExtHostTerminalShellIntegration$shellIntegrationChange",
		"Kind": "Notification",
		"Shape": "ExtHostTerminalShellIntegration",
		"Proxy": "$shellIntegrationChange"
	},
	{
		"Key": "ExtHostTesting$acceptDiff",
		"Kind": "Notification",
		"Shape": "ExtHostTesting",
		"Proxy": "$acceptDiff"
	},
	{
		"Key": "ExtHostTesting$cancelExtensionTestRun",
		"Kind": "Notification",
		"Shape": "ExtHostTesting",
		"Proxy": "$cancelExtensionTestRun"
	},
	{
		"Key": "ExtHostTesting$disposeRun",
		"Kind": "Notification",
		"Shape": "ExtHostTesting",
		"Proxy": "$disposeRun"
	},
	{
		"Key": "ExtHostTesting$disposeTestFollowups",
		"Kind": "Notification",
		"Shape": "ExtHostTesting",
		"Proxy": "$disposeTestFollowups"
	},
	{
		"Key": "ExtHostTesting$executeTestFollowup",
		"Kind": "Request",
		"Shape": "ExtHostTesting",
		"Proxy": "$executeTestFollowup"
	},
	{
		"Key": "ExtHostTesting$getCoverageDetails",
		"Kind": "Request",
		"Shape": "ExtHostTesting",
		"Proxy": "$getCoverageDetails"
	},
	{
		"Key": "ExtHostTesting$getTestsRelatedToCode",
		"Kind": "Request",
		"Shape": "ExtHostTesting",
		"Proxy": "$getTestsRelatedToCode"
	},
	{
		"Key": "ExtHostTesting$provideTestFollowups",
		"Kind": "Request",
		"Shape": "ExtHostTesting",
		"Proxy": "$provideTestFollowups"
	},
	{
		"Key": "ExtHostTesting$publishTestResults",
		"Kind": "Notification",
		"Shape": "ExtHostTesting",
		"Proxy": "$publishTestResults"
	},
	{
		"Key": "ExtHostTesting$runControllerTests",
		"Kind": "Request",
		"Shape": "ExtHostTesting",
		"Proxy": "$runControllerTests"
	},
	{
		"Key": "ExtHostTesting$runTests",
		"Kind": "Request",
		"Shape": "ExtHostTesting",
		"Proxy": "$runControllerTests"
	},
	{
		"Key": "ExtHostTesting$setDefaultRunProfiles",
		"Kind": "Notification",
		"Shape": "ExtHostTesting",
		"Proxy": "$setDefaultRunProfiles"
	},
	{
		"Key": "ExtHostTreeView$getChildren",
		"Kind": "Request",
		"Shape": "ExtHostTreeViews",
		"Proxy": "$getChildren"
	},
	{
		"Key": "ExtHostTreeView$getTreeItem",
		"Kind": "Request",
		"Shape": "ExtHostTreeViews",
		"Proxy": "$resolve"
	},
	{
		"Key": "ExtHostTreeViews$changeCheckboxState",
		"Kind": "Notification",
		"Shape": "ExtHostTreeViews",
		"Proxy": "$changeCheckboxState"
	},
	{
		"Key": "ExtHostTreeViews$hasResolve",
		"Kind": "Request",
		"Shape": "ExtHostTreeViews",
		"Proxy": "$hasResolve"
	},
	{
		"Key": "ExtHostTunnelService$applyCandidateFilter",
		"Kind": "Request",
		"Shape": "ExtHostTunnelService",
		"Proxy": "$applyCandidateFilter"
	},
	{
		"Key": "ExtHostTunnelService$closeTunnel",
		"Kind": "Notification",
		"Shape": "ExtHostTunnelService",
		"Proxy": "$closeTunnel"
	},
	{
		"Key": "ExtHostTunnelService$forwardPort",
		"Kind": "Request",
		"Shape": "ExtHostTunnelService",
		"Proxy": "$forwardPort"
	},
	{
		"Key": "ExtHostTunnelService$onDidTunnelsChange",
		"Kind": "Notification",
		"Shape": "ExtHostTunnelService",
		"Proxy": "$onDidTunnelsChange"
	},
	{
		"Key": "ExtHostTunnelService$providePortAttributes",
		"Kind": "Request",
		"Shape": "ExtHostTunnelService",
		"Proxy": "$providePortAttributes"
	},
	{
		"Key": "ExtHostTunnelService$registerCandidateFinder",
		"Kind": "Notification",
		"Shape": "ExtHostTunnelService",
		"Proxy": "$registerCandidateFinder"
	},
	{
		"Key": "ExtHostUriOpeners$canOpenUri",
		"Kind": "Request",
		"Shape": "ExtHostUriOpeners",
		"Proxy": "$canOpenUri"
	},
	{
		"Key": "ExtHostUriOpeners$openUri",
		"Kind": "Request",
		"Shape": "ExtHostUriOpeners",
		"Proxy": "$openUri"
	},
	{
		"Key": "ExtHostWebviewPanels$deserializeWebviewPanel",
		"Kind": "Request",
		"Shape": "ExtHostWebviewPanels",
		"Proxy": "$deserializeWebviewPanel"
	},
	{
		"Key": "ExtHostWebviews$onMissingCsp",
		"Kind": "Notification",
		"Shape": "ExtHostWebviews",
		"Proxy": "$onMissingCsp"
	},
	{
		"Key": "ExtHostWindow$onDidChangeActiveNativeWindowHandle",
		"Kind": "Notification",
		"Shape": "ExtHostWindow",
		"Proxy": "$onDidChangeActiveNativeWindowHandle"
	},
	{
		"Key": "ExtHostWindow$onDidChangeWindowActive",
		"Kind": "Notification",
		"Shape": "ExtHostWindow",
		"Proxy": "$onDidChangeWindowActive"
	},
	{
		"Key": "ExtHostWindow$onDidChangeWindowFocus",
		"Kind": "Notification",
		"Shape": "ExtHostWindow",
		"Proxy": "$onDidChangeWindowFocus"
	},
	{
		"Key": "ExtHostWorkspace$acceptWorkspaceFolderLocations",
		"Kind": "Notification",
		"Shape": "ExtHostWorkspace",
		"Proxy": "$acceptWorkspaceFolderLocations"
	},
	{
		"Key": "ExtHostWorkspace$getEditSessionIdentifier",
		"Kind": "Request",
		"Shape": "ExtHostWorkspace",
		"Proxy": "$getEditSessionIdentifier"
	},
	{
		"Key": "ExtHostWorkspace$handleTextSearchResult",
		"Kind": "Notification",
		"Shape": "ExtHostWorkspace",
		"Proxy": "$handleTextSearchResult"
	},
	{
		"Key": "ExtHostWorkspace$onDidChangeWorkspaceTrustedFolders",
		"Kind": "Notification",
		"Shape": "ExtHostWorkspace",
		"Proxy": "$onDidChangeWorkspaceTrustedFolders"
	},
	{
		"Key": "ExtHostWorkspace$onDidGrantWorkspaceTrust",
		"Kind": "Notification",
		"Shape": "ExtHostWorkspace",
		"Proxy": "$onDidGrantWorkspaceTrust"
	},
	{
		"Key": "ExtHostWorkspace$onWillCreateEditSessionIdentity",
		"Kind": "Request",
		"Shape": "ExtHostWorkspace",
		"Proxy": "$onWillCreateEditSessionIdentity"
	},
	{
		"Key": "ExtHostWorkspace$provideCanonicalUri",
		"Kind": "Request",
		"Shape": "ExtHostWorkspace",
		"Proxy": "$provideCanonicalUri"
	},
	{
		"Key": "ExtHostWorkspace$provideEditSessionIdentityMatch",
		"Kind": "Request",
		"Shape": "ExtHostWorkspace",
		"Proxy": "$provideEditSessionIdentityMatch"
	},
	{
		"Key": "comments.createCommentThreadTemplate",
		"Kind": "Request",
		"Shape": "ExtHostComments",
		"Proxy": "$createCommentThreadTemplate"
	},
	{
		"Key": "comments.deleteCommentThread",
		"Kind": "Notification",
		"Shape": "ExtHostComments",
		"Proxy": "$deleteCommentThread"
	},
	{
		"Key": "comments.provideCommentingRanges",
		"Kind": "Request",
		"Shape": "ExtHostComments",
		"Proxy": "$provideCommentingRanges"
	},
	{
		"Key": "comments.setActiveComment",
		"Kind": "Request",
		"Shape": "ExtHostComments",
		"Proxy": "$setActiveComment"
	},
	{
		"Key": "comments.toggleReaction",
		"Kind": "Request",
		"Shape": "ExtHostComments",
		"Proxy": "$toggleReaction"
	},
	{
		"Key": "comments.updateCommentThread",
		"Kind": "Request",
		"Shape": "ExtHostComments",
		"Proxy": "$updateCommentThread"
	},
	{
		"Key": "comments.updateCommentThreadTemplate",
		"Kind": "Request",
		"Shape": "ExtHostComments",
		"Proxy": "$updateCommentThreadTemplate"
	},
	{
		"Key": "configuration.change",
		"Kind": "Notification",
		"Shape": "ExtHostConfiguration",
		"Proxy": "$acceptConfigurationChanged"
	},
	{
		"Key": "configuration.changed",
		"Kind": "Notification",
		"Shape": "ExtHostConfiguration",
		"Proxy": "$acceptConfigurationChanged"
	},
	{
		"Key": "dataChannels.onDidReceiveData",
		"Kind": "Notification",
		"Shape": "ExtHostDataChannels",
		"Proxy": "$onDidReceiveData"
	},
	{
		"Key": "debug.focusStackFrame",
		"Kind": "Request",
		"Shape": "ExtHostDebugService",
		"Proxy": "$acceptStackFrameFocus"
	},
	{
		"Key": "decorations.provide",
		"Kind": "Request",
		"Shape": "ExtHostDecorations",
		"Proxy": "$provideDecorations"
	},
	{
		"Key": "document.willSave",
		"Kind": "Notification",
		"Shape": "ExtHostDocumentSaveParticipant",
		"Proxy": "$participateInSave"
	},
	{
		"Key": "editorInsets.onDidDispose",
		"Kind": "Notification",
		"Shape": "ExtHostEditorInsets",
		"Proxy": "$onDidDispose"
	},
	{
		"Key": "editorInsets.onDidReceiveMessage",
		"Kind": "Notification",
		"Shape": "ExtHostEditorInsets",
		"Proxy": "$onDidReceiveMessage"
	},
	{
		"Key": "extensionHost.close",
		"Kind": "Notification",
		"Shape": "ExtHostExtensionService",
		"Proxy": "$drainExtensionLocks"
	},
	{
		"Key": "extensionHost.reload",
		"Kind": "Notification",
		"Shape": "ExtHostExtensionService",
		"Proxy": "$drainExtensionLocks"
	},
	{
		"Key": "fs.acceptProviderInfos",
		"Kind": "Request",
		"Shape": "ExtHostFileSystemInfo",
		"Proxy": "$acceptProviderInfos"
	},
	{
		"Key": "fs.close",
		"Kind": "Request",
		"Shape": "ExtHostFileSystem",
		"Proxy": "$close"
	},
	{
		"Key": "fs.copy",
		"Kind": "Request",
		"Shape": "ExtHostFileSystem",
		"Proxy": "$copy"
	},
	{
		"Key": "fs.delete",
		"Kind": "Request",
		"Shape": "ExtHostFileSystem",
		"Proxy": "$delete"
	},
	{
		"Key": "fs.mkdir",
		"Kind": "Request",
		"Shape": "ExtHostFileSystem",
		"Proxy": "$mkdir"
	},
	{
		"Key": "fs.open",
		"Kind": "Request",
		"Shape": "ExtHostFileSystem",
		"Proxy": "$open"
	},
	{
		"Key": "fs.read",
		"Kind": "Request",
		"Shape": "ExtHostFileSystem",
		"Proxy": "$read"
	},
	{
		"Key": "fs.readFile",
		"Kind": "Request",
		"Shape": "ExtHostFileSystem",
		"Proxy": "$readFile"
	},
	{
		"Key": "fs.readdir",
		"Kind": "Request",
		"Shape": "ExtHostFileSystem",
		"Proxy": "$readdir"
	},
	{
		"Key": "fs.rename",
		"Kind": "Request",
		"Shape": "ExtHostFileSystem",
		"Proxy": "$rename"
	},
	{
		"Key": "fs.stat",
		"Kind": "Request",
		"Shape": "ExtHostFileSystem",
		"Proxy": "$stat"
	},
	{
		"Key": "fs.unwatch",
		"Kind": "Request",
		"Shape": "ExtHostFileSystem",
		"Proxy": "$unwatch"
	},
	{
		"Key": "fs.watch",
		"Kind": "Request",
		"Shape": "ExtHostFileSystem",
		"Proxy": "$watch"
	},
	{
		"Key": "fs.write",
		"Kind": "Request",
		"Shape": "ExtHostFileSystem",
		"Proxy": "$write"
	},
	{
		"Key": "fs.writeFile",
		"Kind": "Request",
		"Shape": "ExtHostFileSystem",
		"Proxy": "$writeFile"
	},
	{
		"Key": "notebook.cancelCells",
		"Kind": "Request",
		"Shape": "ExtHostNotebookKernels",
		"Proxy": "$cancelCells"
	},
	{
		"Key": "notebook.dataToNotebook",
		"Kind": "Request",
		"Shape": "ExtHostNotebook",
		"Proxy": "$dataToNotebook"
	},
	{
		"Key": "notebook.executeCells",
		"Kind": "Request",
		"Shape": "ExtHostNotebookKernels",
		"Proxy": "$executeCells"
	},
	{
		"Key": "notebook.notebookToData",
		"Kind": "Request",
		"Shape": "ExtHostNotebook",
		"Proxy": "$notebookToData"
	},
	{
		"Key": "notebook.postRendererMessage",
		"Kind": "Notification",
		"Shape": "ExtHostNotebookRenderers",
		"Proxy": "$postRendererMessage"
	},
	{
		"Key": "notebook.provideKernelSourceActions",
		"Kind": "Request",
		"Shape": "ExtHostNotebookKernels",
		"Proxy": "$provideKernelSourceActions"
	},
	{
		"Key": "notebook.provideNotebookCellStatusBarItems",
		"Kind": "Request",
		"Shape": "ExtHostNotebook",
		"Proxy": "$provideNotebookCellStatusBarItems"
	},
	{
		"Key": "notebook.provideVariables",
		"Kind": "Request",
		"Shape": "ExtHostNotebookKernels",
		"Proxy": "$provideVariables"
	},
	{
		"Key": "notebook.releaseNotebookCellStatusBarItems",
		"Kind": "Notification",
		"Shape": "ExtHostNotebook",
		"Proxy": "$releaseNotebookCellStatusBarItems"
	},
	{
		"Key": "notebook.saveNotebook",
		"Kind": "Request",
		"Shape": "ExtHostNotebook",
		"Proxy": "$saveNotebook"
	},
	{
		"Key": "notebook.searchInNotebooks",
		"Kind": "Request",
		"Shape": "ExtHostNotebook",
		"Proxy": "$searchInNotebooks"
	},
	{
		"Key": "profileContent.readProfile",
		"Kind": "Request",
		"Shape": "ExtHostProfileContentHandlers",
		"Proxy": "$readProfile"
	},
	{
		"Key": "profileContent.saveProfile",
		"Kind": "Request",
		"Shape": "ExtHostProfileContentHandlers",
		"Proxy": "$saveProfile"
	},
	{
		"Key": "progress.cancel",
		"Kind": "Notification",
		"Shape": "ExtHostProgress",
		"Proxy": "$acceptProgressCanceled"
	},
	{
		"Key": "quickDiff.acceptSourceControlDiffInformation",
		"Kind": "Notification",
		"Shape": "ExtHostQuickDiff",
		"Proxy": "$acceptSourceControlDiffInformation"
	},
	{
		"Key": "quickDiff.provideOriginalResource",
		"Kind": "Request",
		"Shape": "ExtHostQuickDiff",
		"Proxy": "$provideOriginalResource"
	},
	{
		"Key": "quickInput.onDidAccept",
		"Kind": "Notification",
		"Shape": "ExtHostQuickOpen",
		"Proxy": "$onDidAccept"
	},
	{
		"Key": "quickInput.onDidChangeActive",
		"Kind": "Notification",
		"Shape": "ExtHostQuickOpen",
		"Proxy": "$onDidChangeActive"
	},
	{
		"Key": "quickInput.onDidChangeSelection",
		"Kind": "Notification",
		"Shape": "ExtHostQuickOpen",
		"Proxy": "$onDidChangeSelection"
	},
	{
		"Key": "quickInput.onDidChangeValue",
		"Kind": "Notification",
		"Shape": "ExtHostQuickOpen",
		"Proxy": "$onDidChangeValue"
	},
	{
		"Key": "quickInput.onDidHide",
		"Kind": "Notification",
		"Shape": "ExtHostQuickOpen",
		"Proxy": "$onDidHide"
	},
	{
		"Key": "quickInput.onDidTriggerButton",
		"Kind": "Notification",
		"Shape": "ExtHostQuickOpen",
		"Proxy": "$onDidTriggerButton"
	},
	{
		"Key": "quickInput.onDidTriggerItemButton",
		"Kind": "Notification",
		"Shape": "ExtHostQuickOpen",
		"Proxy": "$onDidTriggerItemButton"
	},
	{
		"Key": "quickInput.onItemSelected",
		"Kind": "Notification",
		"Shape": "ExtHostQuickOpen",
		"Proxy": "$onItemSelected"
	},
	{
		"Key": "quickInput.poll",
		"Kind": "Request",
		"Shape": "ExtHostQuickOpen",
		"Proxy": "$pollQuickInput"
	},
	{
		"Key": "quickInput.resolveInput",
		"Kind": "Request",
		"Shape": "ExtHostQuickOpen",
		"Proxy": "$resolveInput"
	},
	{
		"Key": "quickInput.resolveShow",
		"Kind": "Request",
		"Shape": "ExtHostQuickOpen",
		"Proxy": "$resolveShow"
	},
	{
		"Key": "quickInput.validate",
		"Kind": "Request",
		"Shape": "ExtHostQuickOpen",
		"Proxy": "$validateInput"
	},
	{
		"Key": "scm.provideArtifactGroups",
		"Kind": "Request",
		"Shape": "ExtHostSCM",
		"Proxy": "$provideArtifactGroups"
	},
	{
		"Key": "scm.provideArtifacts",
		"Kind": "Request",
		"Shape": "ExtHostSCM",
		"Proxy": "$provideArtifacts"
	},
	{
		"Key": "scm.provideHistoryItemChanges",
		"Kind": "Request",
		"Shape": "ExtHostSCM",
		"Proxy": "$provideHistoryItemChanges"
	},
	{
		"Key": "scm.provideHistoryItemRefs",
		"Kind": "Request",
		"Shape": "ExtHostSCM",
		"Proxy": "$provideHistoryItemRefs"
	},
	{
		"Key": "scm.provideHistoryItems",
		"Kind": "Request",
		"Shape": "ExtHostSCM",
		"Proxy": "$provideHistoryItems"
	},
	{
		"Key": "scm.provideOriginalResource",
		"Kind": "Request",
		"Shape": "ExtHostSCM",
		"Proxy": "$provideOriginalResource"
	},
	{
		"Key": "scm.provideSecondaryOriginalResource",
		"Kind": "Request",
		"Shape": "ExtHostSCM",
		"Proxy": "$provideSecondaryOriginalResource"
	},
	{
		"Key": "scm.resolveHistoryItem",
		"Kind": "Request",
		"Shape": "ExtHostSCM",
		"Proxy": "$resolveHistoryItem"
	},
	{
		"Key": "scm.resolveHistoryItemChangeRangeChatContext",
		"Kind": "Request",
		"Shape": "ExtHostSCM",
		"Proxy": "$resolveHistoryItemChangeRangeChatContext"
	},
	{
		"Key": "scm.resolveHistoryItemChatContext",
		"Kind": "Request",
		"Shape": "ExtHostSCM",
		"Proxy": "$resolveHistoryItemChatContext"
	},
	{
		"Key": "scm.resolveHistoryItemRefsCommonAncestor",
		"Kind": "Request",
		"Shape": "ExtHostSCM",
		"Proxy": "$resolveHistoryItemRefsCommonAncestor"
	},
	{
		"Key": "scm.validateInput",
		"Kind": "Request",
		"Shape": "ExtHostSCM",
		"Proxy": "$validateInput"
	},
	{
		"Key": "search.clearCache",
		"Kind": "Request",
		"Shape": "ExtHostSearch",
		"Proxy": "$clearCache"
	},
	{
		"Key": "search.enableExtensionHostSearch",
		"Kind": "Request",
		"Shape": "ExtHostSearch",
		"Proxy": "$enableExtensionHostSearch"
	},
	{
		"Key": "search.getAIName",
		"Kind": "Request",
		"Shape": "ExtHostSearch",
		"Proxy": "$getAIName"
	},
	{
		"Key": "search.provideAITextSearchResults",
		"Kind": "Request",
		"Shape": "ExtHostSearch",
		"Proxy": "$provideAITextSearchResults"
	},
	{
		"Key": "search.provideFileSearchResults",
		"Kind": "Request",
		"Shape": "ExtHostSearch",
		"Proxy": "$provideFileSearchResults"
	},
	{
		"Key": "search.provideTextSearchResults",
		"Kind": "Request",
		"Shape": "ExtHostSearch",
		"Proxy": "$provideTextSearchResults"
	},
	{
		"Key": "test.acceptDiff",
		"Kind": "Notification",
		"Shape": "ExtHostTesting",
		"Proxy": "$acceptDiff"
	},
	{
		"Key": "test.cancelExtensionTestRun",
		"Kind": "Notification",
		"Shape": "ExtHostTesting",
		"Proxy": "$cancelExtensionTestRun"
	},
	{
		"Key": "test.configureRunProfile",
		"Kind": "Request",
		"Shape": "ExtHostTesting",
		"Proxy": "$configureRunProfile"
	},
	{
		"Key": "test.disposeRun",
		"Kind": "Notification",
		"Shape": "ExtHostTesting",
		"Proxy": "$disposeRun"
	},
	{
		"Key": "test.disposeTestFollowups",
		"Kind": "Notification",
		"Shape": "ExtHostTesting",
		"Proxy": "$disposeTestFollowups"
	},
	{
		"Key": "test.executeTestFollowup",
		"Kind": "Request",
		"Shape": "ExtHostTesting",
		"Proxy": "$executeTestFollowup"
	},
	{
		"Key": "test.expandTest",
		"Kind": "Request",
		"Shape": "ExtHostTesting",
		"Proxy": "$expandTest"
	},
	{
		"Key": "test.getCoverageDetails",
		"Kind": "Request",
		"Shape": "ExtHostTesting",
		"Proxy": "$getCoverageDetails"
	},
	{
		"Key": "test.getRelatedCode",
		"Kind": "Request",
		"Shape": "ExtHostTesting",
		"Proxy": "$getCodeRelatedToTest"
	},
	{
		"Key": "test.getTestsRelatedToCode",
		"Kind": "Request",
		"Shape": "ExtHostTesting",
		"Proxy": "$getTestsRelatedToCode"
	},
	{
		"Key": "test.poll",
		"Kind": "Request",
		"Shape": "ExtHostTesting",
		"Proxy": "$pollTests"
	},
	{
		"Key": "test.provideTestFollowups",
		"Kind": "Request",
		"Shape": "ExtHostTesting",
		"Proxy": "$provideTestFollowups"
	},
	{
		"Key": "test.publishTestResults",
		"Kind": "Notification",
		"Shape": "ExtHostTesting",
		"Proxy": "$publishTestResults"
	},
	{
		"Key": "test.refreshTests",
		"Kind": "Request",
		"Shape": "ExtHostTesting",
		"Proxy": "$refreshTests"
	},
	{
		"Key": "test.runTests",
		"Kind": "Request",
		"Shape": "ExtHostTesting",
		"Proxy": "$runControllerTests"
	},
	{
		"Key": "test.setDefaultRunProfiles",
		"Kind": "Notification",
		"Shape": "ExtHostTesting",
		"Proxy": "$setDefaultRunProfiles"
	},
	{
		"Key": "test.startContinuousRun",
		"Kind": "Request",
		"Shape": "ExtHostTesting",
		"Proxy": "$startContinuousRun"
	},
	{
		"Key": "test.syncTests",
		"Kind": "Request",
		"Shape": "ExtHostTesting",
		"Proxy": "$syncTests"
	},
	{
		"Key": "tree.handleDrag",
		"Kind": "Request",
		"Shape": "ExtHostTreeViews",
		"Proxy": "$handleDrag"
	},
	{
		"Key": "tree.handleDrop",
		"Kind": "Request",
		"Shape": "ExtHostTreeViews",
		"Proxy": "$handleDrop"
	},
	{
		"Key": "tree.releaseDragOperation",
		"Kind": "Notification",
		"Shape": "ExtHostTreeViews",
		"Proxy": "$releaseDragOperation"
	},
	{
		"Key": "tunnel.forwardPort",
		"Kind": "Request",
		"Shape": "ExtHostTunnelService",
		"Proxy": "$forwardPort"
	},
	{
		"Key": "uri.handle",
		"Kind": "Request",
		"Shape": "ExtHostUrls",
		"Proxy": "$handleExternalUri"
	},
	{
		"Key": "url:openExternal",
		"Kind": "Notification",
		"Shape": "ExtHostUriOpeners",
		"Proxy": "$openUri"
	},
	{
		"Key": "webview.deserialize",
		"Kind": "Request",
		"Shape": "ExtHostWebviewPanels",
		"Proxy": "$deserializeWebviewPanel"
	},
	{
		"Key": "webview.dispose",
		"Kind": "Notification",
		"Shape": "ExtHostWebviewViews|ExtHostWebviewPanels",
		"Proxy": "$disposeWebviewView|$onDidDisposeWebviewPanel"
	},
	{
		"Key": "webview.message",
		"Kind": "Notification",
		"Shape": "ExtHostWebviews",
		"Proxy": "$onMessage"
	},
	{
		"Key": "webview.resolveView",
		"Kind": "Request",
		"Shape": "ExtHostWebviewViews",
		"Proxy": "$resolveWebviewView"
	},
	{
		"Key": "webview.viewState",
		"Kind": "Notification",
		"Shape": "ExtHostWebviewViews|ExtHostWebviewPanels",
		"Proxy": "$onDidChangeWebviewViewVisibility|$onDidChangeWebviewPanelViewStates"
	},
	{
		"Key": "window.didChangeActiveTextEditor",
		"Kind": "Notification",
		"Shape": "ExtHostDocumentsAndEditors",
		"Proxy": "$acceptDocumentsAndEditorsDelta"
	},
	{
		"Key": "window.didChangeTextEditorSelection",
		"Kind": "Notification",
		"Shape": "ExtHostEditors",
		"Proxy": "$acceptEditorPropertiesChanged"
	}
];

export const LegacyAliasGroups: ReadonlyArray<{ readonly Methods: readonly string[]; readonly Reason: string }> = [
	{
		"Methods": [
			"configuration.changed",
			"configuration.change",
			"$deltaWorkSpaceFolders"
		],
		"Reason": "Mountain legacy configuration/workspace wire names; canonical vanilla routes are $acceptConfigurationChanged/$initializeConfiguration/$acceptWorkspaceData"
	},
	{
		"Methods": [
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
			"window.didChangeActiveTextEditor"
		],
		"Reason": "Mountain/Sky legacy editor-event spellings; canonical vanilla names are ExtHostDocumentsAndEditors$acceptDocumentsAndEditorsDelta, ExtHostEditors$acceptEditorPropertiesChanged/$acceptEditorPositionData/$acceptEditorDiffInformation and ExtHostEditorTabs$acceptEditorTabModel"
	},
	{
		"Methods": [
			"$fileWatcher:event",
			"$acceptDiagnosticsChanged"
		],
		"Reason": "Mountain legacy file-watcher/diagnostics wire names; canonical vanilla names are $onFileEvent and $acceptMarkersChange"
	},
	{
		"Methods": [
			"$acceptDidCreateFiles",
			"$acceptDidDeleteFiles",
			"$acceptDidRenameFiles"
		],
		"Reason": "Mountain legacy file-operation wire names; they map to ExtHostFileSystemEventService.$onDidRunFileOperation"
	},
	{
		"Methods": [
			"$treeView:selectionChanged",
			"$treeView:collapseElement",
			"$treeView:expandElement",
			"$treeView:visibilityChanged",
			"$provideTreeChildren",
			"ExtHostTreeView$getChildren",
			"ExtHostTreeView$getTreeItem"
		],
		"Reason": "Mountain/Sky legacy tree wire names; canonical vanilla names are ExtHostTreeViews.$setSelectionAndFocus/$setExpanded/$setVisible/$getChildren/$resolve"
	},
	{
		"Methods": [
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
			"ExtHostDebug$substituteVariables"
		],
		"Reason": "Mountain legacy debug wire names; canonical vanilla names are ExtHostDebugService.$acceptBreakpointsDelta/$acceptDebugSessionStarted/$acceptDebugSessionTerminated/$resolveDebugConfiguration/$provideDebugAdapter/$startDASession/$stopDASession/$sendDAMessage"
	},
	{
		"Methods": [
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
			"ExtHostTaskService$terminateTask"
		],
		"Reason": "Mountain legacy task reverse names; canonical vanilla ExtHostTask methods are $provideTasks/$onWillStartTask/$onDidStartTask/$onDidStartTaskProcess/$onDidEndTaskProcess/$OnDidEndTask, with the task-flow adapters for fetch/execute/terminate"
	},
	{
		"Methods": [
			"ExtHostSCM$provideHistoryItemChanges",
			"ExtHostSCM$provideHistoryItemRefs",
			"ExtHostSCM$provideOriginalResource",
			"ExtHostSCM$provideSecondaryOriginalResource",
			"ExtHostSCM$resolveHistoryItem",
			"ExtHostSCM$resolveHistoryItemChangeRangeChatContext",
			"ExtHostSCM$resolveHistoryItemChatContext",
			"ExtHostSCM$resolveHistoryItemRefsCommonAncestor"
		],
		"Reason": "Mountain/vanilla legacy SCM reverse aliases; canonical wire names are the scm.* history/artifact/validation routes and ExtHostSCM$provideOriginalResource"
	},
	{
		"Methods": [
			"ExtHostCustomEditors$onSaveCustomDocument",
			"ExtHostWebviewPanels$deserializeWebviewPanel"
		],
		"Reason": "Mountain legacy custom-editor/webview-panel payload names; canonical vanilla names are ExtHostCustomEditors.$onSave and webview.deserialize / ExtHostWebviewPanels$deserializeWebviewPanel"
	},
	{
		"Methods": [
			"ExtHostTesting$runTests",
			"ExtHostAuthentication$getAccounts",
			"ExtHostAuthentication$getSession",
			"ExtHostStatusBar$ProvideStatusbarTooltip",
			"ExtHostCommands$ExecuteContributedCommand",
			"ExtHostDocumentContentProviders$provideTextDocumentContent"
		],
		"Reason": "Mountain legacy/custom reverse spellings mapped to vanilla ExtHostTesting/ExtHostAuthentication/ExtHostStatusBar/ExtHostCommands/ExtHostDocumentContentProviders methods"
	},
	{
		"Methods": [
			"$acceptTerminalProcessExit",
			"$acceptTerminalCwdChange",
			"$acceptTerminalShellExecutionStart",
			"$acceptTerminalShellExecutionEnd",
			"$acceptTerminalShellIntegrationActivated",
			"$acceptTerminalStateChanged",
			"$acceptExecutedTerminalCommand"
		],
		"Reason": "Mountain legacy terminal wire names; canonical vanilla names are ExtHostTerminalService.$acceptTerminalClosed/$acceptDidExecuteCommand and ExtHostTerminalShellIntegration.$cwdChange/$shellExecutionStart/$shellExecutionEnd/$shellIntegrationChange"
	},
	{
		"Methods": [
			"$prepareCallHierarchyItems",
			"$prepareTypeHierarchyItems"
		],
		"Reason": "Mountain legacy hierarchy item spellings; canonical names are $prepareCallHierarchy / $prepareTypeHierarchy"
	},
	{
		"Methods": [
			"notebook.dataToNotebook",
			"notebook.notebookToData",
			"notebook.provideNotebookCellStatusBarItems",
			"notebook.releaseNotebookCellStatusBarItems"
		],
		"Reason": "Sky/legacy notebook serializer and status-bar wire names; canonical names are ExtHostNotebook$dataToNotebook / $notebookToData / $provideNotebookCellStatusBarItems / $releaseNotebookCellStatusBarItems"
	},
	{
		"Methods": [
			"$onDidReceiveMessage"
		],
		"Reason": "Mountain legacy webview message wire name; the canonical vanilla ExtHostWebviews method is $onMessage"
	}
];

export const IntentionalUnmappedSenders: Readonly<Record<string, string>> = {
	"$acceptCommandExecuted": "Mountain legacy command-executed shim; this ext host has no executed-command event on ExtHostCommands (Reverse Limits)",
	"ExtHostWebviewPanels$serializeAllWebviewPanels": "Mountain legacy webview-panel serializer probe; no ext-host serialize method exists (Reverse Limits)",
	"extensionHostMessage": "raw ext-host frame forwarded by Main.ts before the reverse dispatcher; not a reverse route (Reverse Limits)"
};

export const TierChannelPrefixes: ReadonlyArray<readonly [string, string]> = [
	[
		"commands:",
		"Wind Node-tier command channel family; handled by the Wind/Node tier (Reverse Limits)"
	],
	[
		"localPty:",
		"native PTY channel family handled by Mountain TerminalProvider; extension PTYs use the $acceptProcess* reverse routes (Reverse Limits)"
	],
	[
		"scm:",
		"Wind Node-tier SCM channel family; handled by Wind/Track (Reverse Limits)"
	],
	[
		"debug:",
		"Wind Node-tier debug channel family; handled by Wind/Track (Reverse Limits)"
	],
	[
		"tasks:",
		"Wind Node-tier tasks channel family; handled by Wind/Track (Reverse Limits)"
	],
	[
		"auth:",
		"Wind Node-tier auth channel family; handled by Wind/Track (Reverse Limits)"
	]
];

export const DynamicProxyTargets: Readonly<Record<string, readonly string[]>> = {
	"webview.dispose": [
		"$disposeWebviewView",
		"$onDidDisposeWebviewPanel"
	],
	"webview.viewState": [
		"$onDidChangeWebviewViewVisibility",
		"$onDidChangeWebviewPanelViewStates"
	]
};

export const DynamicShapeTargets: Readonly<Record<string, readonly string[]>> = {
	"webview.dispose": [
		"ExtHostWebviewViews",
		"ExtHostWebviewPanels"
	],
	"webview.viewState": [
		"ExtHostWebviewViews",
		"ExtHostWebviewPanels"
	]
};

export const WorkbenchOnlyReasons: Readonly<Record<string, string>> = {};

export const WorkbenchOnlyFileMethods: Readonly<Record<string, { readonly Methods: readonly string[]; readonly Reason: string }>> = {
	"mainThreadBrowserTunnelProxy.js": {
		"Methods": [
			"$acquireNetworkProxy",
			"$releaseNetworkProxy"
		],
		"Reason": "Browser tunnel-proxy workbench-only callback; no Mountain reverse sender"
	},
	"mainThreadChatAgents2.js": {
		"Methods": [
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
			"$setYieldRequested"
		],
		"Reason": "Chat/agent workbench-only callback; no Mountain reverse sender"
	},
	"mainThreadChatArtifactIntegrations.js": {
		"Methods": [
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
			"$signIn"
		],
		"Reason": "Chat artifact-integration workbench-only callback; no Mountain reverse sender"
	},
	"mainThreadChatCodeMapper.js": {
		"Methods": [
			"$mapCode"
		],
		"Reason": "Chat code-mapper workbench-only callback; mapped edits use ExtHostCodeMapper.$mapCode, not a reverse route"
	},
	"mainThreadChatContext.js": {
		"Methods": [
			"$executeChatContextItemCommand",
			"$provideExplicitChatContext",
			"$provideResourceChatContext",
			"$provideWorkspaceChatContext",
			"$resolveExplicitChatContext",
			"$resolveResourceChatContext"
		],
		"Reason": "Chat context workbench-only callback; no Mountain reverse sender"
	},
	"mainThreadChatDebug.js": {
		"Methods": [
			"$exportChatDebugLog",
			"$getAvailableDebugSessionResources",
			"$importChatDebugLog",
			"$onCoreDebugEvent",
			"$provideChatDebugLog",
			"$resolveChatDebugLogEvent"
		],
		"Reason": "Chat debug workbench-only callback; no Mountain reverse sender"
	},
	"mainThreadChatOutputRenderer.js": {
		"Methods": [
			"$renderChatOutput"
		],
		"Reason": "Chat output-renderer workbench-only callback; no Mountain reverse sender"
	},
	"mainThreadChatSessions.js": {
		"Methods": [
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
			"$resolveChatSessionItem"
		],
		"Reason": "Chat session workbench-only callback; no Mountain reverse sender"
	},
	"mainThreadCommands.js": {
		"Methods": [
			"$getContributedCommandMetadata"
		],
		"Reason": "Command metadata workbench-only callback; Mountain sends ExtHostCommands$ExecuteContributedCommand"
	},
	"mainThreadDebugService.js": {
		"Methods": [
			"$runInTerminal"
		],
		"Reason": "Debug workbench-only callback; Mountain uses the reverse debug routes (visualizers and session-name changes are mapped)"
	},
	"mainThreadInteractive.js": {
		"Methods": [
			"$willAddInteractiveDocument",
			"$willRemoveInteractiveDocument"
		],
		"Reason": "Interactive-editor workbench-only callback; no Mountain reverse sender"
	},
	"mainThreadManagedSockets.js": {
		"Methods": [
			"$openRemoteSocket",
			"$remoteSocketDrain",
			"$remoteSocketEnd",
			"$remoteSocketWrite"
		],
		"Reason": "Managed-socket workbench-only callback; no Mountain reverse sender"
	},
	"mainThreadMeteredConnection.js": {
		"Methods": [
			"$initializeIsConnectionMetered",
			"$onDidChangeIsConnectionMetered"
		],
		"Reason": "Metered-connection workbench-only callback; no Mountain reverse sender"
	},
	"mainThreadSpeech.js": {
		"Methods": [
			"$cancelKeywordRecognitionSession",
			"$cancelSpeechToTextSession",
			"$cancelTextToSpeechSession",
			"$createKeywordRecognitionSession",
			"$createSpeechToTextSession",
			"$createTextToSpeechSession",
			"$createVoiceLiveSession",
			"$synthesizeSpeech"
		],
		"Reason": "Speech workbench-only callback; no Mountain reverse sender"
	},
	"mainThreadTimeline.js": {
		"Methods": [
			"$getTimeline"
		],
		"Reason": "Timeline workbench-only callback; no Mountain reverse sender"
	}
};

export const WorkbenchOnlyCallbacks: Readonly<Record<string, { readonly Files: readonly string[]; readonly Reason: string }>> = {
	"$acceptCommentThreads": {
		"Files": [
			"mainThreadCommentThreadsView.js"
		],
		"Reason": "Comment-threads-view workbench callback; no compiled ext-host `$acceptCommentThreads` method and no Mountain sender"
	},
	"$getCanonicalURI": {
		"Files": [
			"mainThreadExtensionService.js"
		],
		"Reason": "ExtensionHostProxy workbench-only canonical-URI resolution; Mountain has no reverse sender for it"
	},
	"$initializeWorkspace": {
		"Files": [
			"mainThreadWorkspace.js"
		],
		"Reason": "Workbench startup callback; Mountain initializes the ext-host workspace through `$deltaWorkSpaceFolders` -> `ExtHostWorkspace.$acceptWorkspaceData`, which `$initializeWorkspace` delegates to"
	},
	"$resolveAuthority": {
		"Files": [
			"mainThreadExtensionService.js"
		],
		"Reason": "ExtensionHostProxy workbench-only remote-authority resolution; Mountain has no reverse sender for it"
	},
	"$revealCommentThread": {
		"Files": [
			"mainThreadCommentThreadsView.js"
		],
		"Reason": "Comment-threads-view workbench callback; ext host exposes `$setActiveComment`, which Mountain sends through the comments routes"
	},
	"$setRemoteEnvironment": {
		"Files": [
			"mainThreadExtensionService.js"
		],
		"Reason": "browser ext host has no `$setRemoteEnvironment` method (it exists only in the node/worker ext-host builds); Mountain has no reverse sender"
	},
	"$startExtensionHost": {
		"Files": [
			"mainThreadExtensionService.js"
		],
		"Reason": "Cocoon's Drive starts the extension host itself (`$startExtensionHost` is workbench-only); Mountain has no reverse sender"
	},
	"$updateRemoteConnectionData": {
		"Files": [
			"mainThreadExtensionService.js",
			"mainThreadRemoteConnectionData.js"
		],
		"Reason": "workbench remote-connection-data callback reached through both the ExtensionHostProxy and the remote-connection service; Mountain has no reverse sender"
	}
};

export const DynamicSenderReasons: Readonly<Record<string, string>> = {
	"Environment/DocumentProvider/Notifications.rs": "SendDocumentMetadata forwards a literal from NotifyModelLanguageChanged/NotifyDirtyStateChanged/NotifyReadonlyStateChanged/NotifyEncodingChanged; those literals are extracted as evidence",
	"Environment/FileSystemProvider/Bridge.rs": "Send forwards an fs.* literal from Stat/ReadFile/ReadDirectory/WriteFile/CreateDirectory/Delete/Rename/Copy/Watch/Unwatch; those fs.* literals are extracted as evidence",
	"Environment/IPCProvider.rs": "IPC provider trait implementation receives the method from its caller; concrete senders are extracted at their call sites",
	"Environment/IPCProvider/Queue.rs": "offline notification queue flush replays the method supplied to Enqueue; concrete senders are extracted at their call sites",
	"Environment/LanguageFeatureProvider/FeatureMethods/InvokeProvider.rs": "ForwardCancellable forwards a method chosen by FallbackMethod/Forward::Request_Method; those literals are extracted as evidence",
	"Environment/LanguageFeatureProvider/FeatureMethods/InvokeProviderMethod.rs": "InvokeProviderMethod forwards the caller-supplied method; literal callers are extracted as evidence",
	"Environment/LanguageModelProvider.rs": "ReverseRequest forwards a caller-supplied method name; its callers pass literals (provideLanguageModelChatInfo, invokeTool, provideEmbeddings, isFileIgnored, ExtHostAiEmbeddingVector$provideAiEmbeddingVector) checked in source",
	"Environment/OutputProvider/ChannelVisibility.rs": "SendNotificationToSideCar builds ExtHostOutputService$setVisibleChannel from Target::Enum::ExtHostOutputService plus a literal suffix; the concrete method is extracted as evidence",
	"Environment/StatusBarProvider/EntryManagement.rs": "SendNotificationToSideCar builds ExtHostStatusBar$acceptStaticEntries from Target::Enum::ExtHostStatusBar plus a literal suffix; the concrete method is extracted as evidence",
	"Environment/TerminalProvider.rs": "SendCocoonNotification and SendTerminalProviderRequest forward literals from their callers; those literals are extracted as evidence",
	"IPC/WindServiceHandlers/Cocoon/Notify.rs": "Sky/Wind generic notification passthrough; the method is supplied by the caller, not a fixed reverse route",
	"IPC/WindServiceHandlers/Cocoon/Request.rs": "Sky/Wind generic request passthrough; the method is supplied by the caller, not a fixed reverse route",
	"IPC/WindServiceHandlers/Debug.rs": "Wind debug command passthrough; the method is supplied by the caller",
	"IPC/WindServiceHandlers/DispatchMatch.rs": "Wind generic dispatch passthrough; literal $treeView:* methods are extracted as evidence, other methods are supplied by the caller",
	"RPC/CocoonService/GenericRequest/Passthrough.rs": "generic request passthrough dispatches the caller-supplied method through Track; literal scm/* routes are handled by Track claims",
	"Track/Effect/CreateEffectForRequest/Commands.rs": "Sky command fallback supplies Fallback_Method; the default ExtHostCommands$ExecuteContributedCommand sender is extracted from CommandProvider",
	"Track/Effect/CreateEffectForRequest/MainThread/MainThreadChat.rs": "NotifyPromptFileChange selects the ExtHostChatAgents2$onDidChange* method with a match over a type argument; those literal methods are mapped in Reverse.ts and checked in source",
	"Track/Effect/CreateEffectForRequest/MainThread/MainThreadLanguageModels.rs": "ReverseRequest forwards a caller-supplied method name; its callers pass literals (ExtHostChatProvider$*, ExtHostLanguageModelTools$*, ExtHostEmbeddings$*, ExtHostAiRelatedInformation$*, ExtHostAiEmbeddingVector$provideAiEmbeddingVector, ExtHostAiSettingsSearch$startSearch) checked in source",
	"Track/Effect/CreateEffectForRequest/MainThread/MainThreadNotebooks.rs": "NotifyExtHost and ReverseRequest forward caller-supplied method names; their callers pass literals (ExtHostNotebook$*, ExtHostNotebookDocuments$*) checked in source",
	"Track/Effect/CreateEffectForRequest/Utilities/Proxy.rs": "ProxyCocoon builds the method from Target::Enum plus a caller suffix; concrete call sites are extracted as evidence",
	"Vine/Client/SendNotification.rs": "Vine client helper; the method is supplied by its caller",
	"Vine/Client/SendRequest.rs": "Vine client helper; the method is supplied by its caller",
	"Vine/Server/MountainVinegRPCService.rs": "Vine server generic dispatch; literal $activateByEvent senders are extracted as evidence"
};
