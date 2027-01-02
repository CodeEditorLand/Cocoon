/**
 * # Cocoon/Test/Reverse/Value/ExtHostContext.ts: vanilla ExtHostContext shape identifiers used by the Reverse bridge tests.
 *
 * @module Test/Reverse/Value/ExtHostContext
 */

/** Vanilla ExtHostContext shape identifiers used by the Reverse bridge tests. */
export default {
	ExtHostAuthentication: { nid: 14, sid: "ExtHostAuthentication" },

	ExtHostBrowsers: { nid: 29, sid: "ExtHostBrowsers" },

	ExtHostChatProvider: { nid: 30, sid: "ExtHostChatProvider" },

	ExtHostCommands: { nid: 15, sid: "ExtHostCommands" },

	ExtHostConfiguration: { nid: 5, sid: "ExtHostConfiguration" },

	ExtHostCustomEditors: { nid: 8, sid: "ExtHostCustomEditors" },

	ExtHostDebugService: { nid: 9, sid: "ExtHostDebugService" },

	ExtHostDecorations: { nid: 12, sid: "ExtHostDecorations" },

	ExtHostDocumentContentProviders: {
		nid: 16,

		sid: "ExtHostDocumentContentProviders",
	},

	ExtHostDocumentSaveParticipant: {
		nid: 17,

		sid: "ExtHostDocumentSaveParticipant",
	},

	ExtHostDocuments: { nid: 18, sid: "ExtHostDocuments" },

	ExtHostDocumentsAndEditors: {
		nid: 19,

		sid: "ExtHostDocumentsAndEditors",
	},

	ExtHostEditorTabs: { nid: 27, sid: "ExtHostEditorTabs" },

	ExtHostEditors: { nid: 28, sid: "ExtHostEditors" },

	ExtHostExtensionService: { nid: 7, sid: "ExtHostExtensionService" },

	ExtHostFileSystem: { nid: 26, sid: "ExtHostFileSystem" },

	ExtHostFileSystemEventService: {
		nid: 20,

		sid: "ExtHostFileSystemEventService",
	},

	ExtHostLanguageFeatures: { nid: 13, sid: "ExtHostLanguageFeatures" },

	ExtHostLanguageModelTools: {
		nid: 31,

		sid: "ExtHostLanguageModelTools",
	},

	ExtHostLanguages: { nid: 32, sid: "ExtHostLanguages" },

	ExtHostMcp: { nid: 33, sid: "ExtHostMcp" },

	ExtHostNotebook: { nid: 38, sid: "ExtHostNotebook" },

	ExtHostNotebookDocumentSaveParticipant: {
		nid: 44,

		sid: "ExtHostNotebookDocumentSaveParticipant",
	},

	ExtHostNotebookDocuments: { nid: 39, sid: "ExtHostNotebookDocuments" },

	ExtHostOutputService: { nid: 40, sid: "ExtHostOutputService" },

	ExtHostProgress: { nid: 1, sid: "ExtHostProgress" },

	ExtHostSCM: { nid: 10, sid: "ExtHostSCM" },

	ExtHostSecretState: { nid: 34, sid: "ExtHostSecretState" },

	ExtHostShare: { nid: 41, sid: "ExtHostShare" },

	ExtHostStatusBar: { nid: 21, sid: "ExtHostStatusBar" },

	ExtHostStorage: { nid: 35, sid: "ExtHostStorage" },

	ExtHostTask: { nid: 22, sid: "ExtHostTask" },

	ExtHostTelemetry: { nid: 36, sid: "ExtHostTelemetry" },

	ExtHostTerminalService: { nid: 23, sid: "ExtHostTerminalService" },

	ExtHostTerminalShellIntegration: {
		nid: 24,

		sid: "ExtHostTerminalShellIntegration",
	},

	ExtHostTheming: { nid: 25, sid: "ExtHostTheming" },

	ExtHostTreeViews: { nid: 11, sid: "ExtHostTreeViews" },

	ExtHostTunnelService: { nid: 37, sid: "ExtHostTunnelService" },

	ExtHostWebviewPanels: { nid: 2, sid: "ExtHostWebviewPanels" },

	ExtHostWebviewViews: { nid: 3, sid: "ExtHostWebviewViews" },

	ExtHostWebviews: { nid: 4, sid: "ExtHostWebviews" },

	ExtHostWindow: { nid: 42, sid: "ExtHostWindow" },

	ExtHostWorkspace: { nid: 6, sid: "ExtHostWorkspace" },
} as Record<string, { nid: number; sid: string }>;
