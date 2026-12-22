/**
 * # Cocoon/Test/Reverse.test.ts: Mountain/Sky reverse bridge gate.
 *
 * @module Test/Reverse
 *
 * ## Contract
 *
 * - `routes Sky methods to the vanilla ExtHostContext proxies`: the tables
 *   contain `$deltaWorkSpaceFolders`, `configuration.change`,
 *   `configuration.changed`, `webview.message`, `webview.dispose`,
 *   `webview.viewState`, `progress.cancel`, `tree.releaseDragOperation`,
 *   `ExtHostCustomEditors$resolveCustomEditor` (notifications) and
 *   `$activateByEvent`, `$deltaExtensions`, `webview.resolveView`,
 *   `webview.deserialize`, `tree.handleDrag`, `tree.handleDrop`,
 *   `scm.provideOriginalResource`, `scm.provideHistoryItems`,
 *   `scm.provideArtifactGroups`, `scm.provideArtifacts`, `scm.validateInput`,
 *   `ExtHostCustomEditors$onSaveCustomDocument`, `debug.focusStackFrame`
 *   (requests) plus the language-feature `$provide*`/`$prepare*`/
 *   `$resolveRenameLocation` request routes and the quickInput/test/
 *   decoration/URI routes,
 *   with the verified shape/method pairs:
 *   `ExtHostWebviews.$onMessage`,
 *   `ExtHostWebviewPanels.$onDidDisposeWebviewPanel` /
 *   `ExtHostWebviewViews.$disposeWebviewView`,
 *   `ExtHostWebviewPanels.$onDidChangeWebviewPanelViewStates` /
 *   `ExtHostWebviewViews.$onDidChangeWebviewViewVisibility`,
 *   `ExtHostWebviewViews.$resolveWebviewView`,
 *   `ExtHostProgress.$acceptProgressCanceled`,
 *   `ExtHostConfiguration.$acceptConfigurationChanged`,
 *   `ExtHostWorkspace.$acceptWorkspaceData`,
 *   `ExtHostExtensionService.$activateByEvent`,
 *   `ExtHostExtensionService.$deltaExtensions`,
 *   `ExtHostTreeViews.$handleDrag` / `$handleDrop` / `$releaseDragOperation`,
 *   `ExtHostSCM.$provideOriginalResource` / `$provideHistoryItems` /
 *   `$provideArtifactGroups` / `$provideArtifacts` / `$validateInput`,
 *   `ExtHostWebviewPanels.$deserializeWebviewPanel`,
 *   `ExtHostCustomEditors.$onSave` / `$resolveCustomEditor`,
 *   `ExtHostDebugService.$acceptStackFrameFocus`, and the language-feature
 *   routes `ExtHostLanguageFeatures.$provide*` / `$prepare*` /
 *   `$resolveRenameLocation` plus
 *   `ExtHostDecorations.$provideDecorations`.
 * - `language-feature routes rebuild Mountain's argument arrays`: hover adds
 *   the missing hover context and trailing cancellation stub, tagged
 *   `{ external, $mid: 1 }` URIs become URI components, `{ line, character }`
 *   and `{ Character, Line }` positions become `{ lineNumber, column }`,
 *   `$prepareCallHierarchyItems` / `$prepareTypeHierarchyItems` reach
 *   `$prepareCallHierarchy` / `$prepareTypeHierarchy`, missing contexts become
 *   `{}` and `$provideFileDecoration` batches one decoration request and
 *   unwraps the reply tuple. Semantic-token VSBuffer replies decode to
 *   `{ id, type: "full", data }`; non-array payloads and missing handles/URIs
 *   are explicit `InvalidArguments` / `MissingHandle` / `MissingUri` errors.
 * - `configuration.changed applies the normalized configuration and change`:
 *   the payload `{ configuration, change }` reaches
 *   `ExtHostConfiguration.$acceptConfigurationChanged(data, change)` with all
 *   six vanilla scopes and the nested contents intact; a payload without data
 *   or cache is `Cocoon:Reverse:MissingConfiguration:configuration.changed`.
 * - `configuration.change applies full payloads and acknowledges keys-only`:
 *   legacy keys-only notifications make no ext-host call; a full configuration
 *   payload is applied like `configuration.changed`.
 * - `$deltaWorkSpaceFolders calls ExtHostWorkspace.$acceptWorkspaceData`:
 *   the full `workspace` payload is normalized (folder and configuration URIs
 *   become component records) and sent with mode `1`; a workspace-less delta is
 *   applied to the cached workspace (removals, additions, re-indexing), and
 *   `workspace: null` sends `null`.
 * - `$deltaExtensions builds a vanilla delta and calls ExtHostExtensionService`:
 *   Mountain's `{ toAdd, toRemove }` payload is normalized into
 *   `{ addActivationEvents, myToAdd, myToRemove, toAdd, toRemove, versionId }`
 *   with identifier `_lower` values, URI component locations and synthesized
 *   activation-event entries.
 * - `$activateByEvent calls ExtHostExtensionService.$activateByEvent`:
 *   `{ activationEvent }` reaches `(event, kind)` with kind `0` by default and
 *   an explicit `activationKind` forwarded; a missing event is
 *   `Cocoon:Reverse:MissingActivationEvent:$activateByEvent`.
 * - `webview.message serializes the message and calls ExtHostWebviews.$onMessage`:
 *   panel and view payloads both reach `$onMessage(handle, JSON, { value: [] })`.
 * - `webview.resolveView calls ExtHostWebviewViews.$resolveWebviewView`:
 *   arguments are `(handle, viewId, title, state, cancellationStub)`, the stub
 *   satisfies the vanilla `isCancellationToken` shape, and the request result
 *   is the JSON text `"null"`.
 * - `webview.viewState`: panel payloads become
 *   `{ [handle]: { active, visible, position } }` with 1-based `viewColumn`
 *   converted to 0-based `position`; view payloads wait for
 *   `webview.resolveView` and are applied afterwards.
 * - `webview.dispose`: panel payloads call `$onDidDisposeWebviewPanel`; view
 *   payloads call `$disposeWebviewView` after resolution (or are remembered
 *   until resolution).
 * - `progress.cancel`: stringified numeric handles from Sky are coerced back
 *   to numbers before `$acceptProgressCanceled`.
 * - `tree.handleDrag`/`tree.handleDrop`/`tree.releaseDragOperation` call
 *   `ExtHostTreeViews` with the drag payload and a cancellation stub; the
 *   drop's optional trailing arguments are forwarded unchanged.
 * - `scm.*` routes call `ExtHostSCM` with the handle, normalized URI/options/
 *   group/value and a cancellation stub; `scm.validateInput` returns the
 *   ext host's `[message, type]` result unchanged.
 * - `webview.deserialize` calls
 *   `ExtHostWebviewPanels.$deserializeWebviewPanel(handle, viewType, initData, position)`.
 * - `ExtHostCustomEditors$onSaveCustomDocument` normalizes Mountain's
 *   identifier payload to `$onSave(resourceComponents, viewType, stub)`, and
 *   `ExtHostCustomEditors$resolveCustomEditor` reorders Mountain's
 *   `[resource, viewType, handle]` payload and synthesizes minimal init data.
 * - `debug.focusStackFrame` maps `{ focus }` to `$acceptStackFrameFocus`;
 *   `{ focus: null }` clears the active stack item and an invalid DTO is
 *   `Cocoon:Reverse:InvalidFocus:debug.focusStackFrame`.
 * - `unknown methods, invalid JSON and missing handles are explicit errors`:
 *   unmapped request/notification names answer
 *   `Cocoon:Reverse:UnmappedRequest/Notification:<method>`, bad JSON answers
 *   `Cocoon:Reverse:InvalidJson:<method>`, missing handles answer
 *   `Cocoon:Reverse:MissingHandle:<method>`, and ext-host failures are wrapped
 *   as `Cocoon:Reverse:Failed:<method>:<detail>`. Route-specific validation
 *   errors use `MissingOperationUuid`, `MissingUri`, `MissingResource`,
 *   `MissingViewType`, `InvalidRequestId` and `InvalidFocus` with the method
 *   suffix.
 * - `extensionHostMessage is not mapped here`: `Main.ts` keeps forwarding it
 *   raw to the ext-host sink.
 * - `RelayMethod maps tree drop-file data to $tree:resolveDropFileData`: the
 *   Relay method table keeps Mountain's tree drop-file wire name.
 *
 * ## Limits
 *
 * - Uses a fake RPC proxy that records calls; no compiled Rest ext-host module
 *   is imported, so the method-name proof is the source audit recorded in the
 *   module contract.
 * - Workspace-delta tests always supply or pre-cache a workspace; seeding from
 *   `LAND_INIT_DATA_FILE` is covered by the payload-with-workspace path and the
 *   cached-state path, not by reading a file in the test.
 * - Does not exercise the live gRPC server or the ext-host RPC serialization.
 */

import { describe, expect, it } from "vitest";

import {
	CancellationTokenStub,
	CreateReverse,
	ReverseNotifications,
	ReverseRequests,
} from "../Source/Protocol/Reverse.js";

import { RelayMethod } from "../Source/Protocol/Relay.js";

import { GrpcStatus } from "../Source/Protocol/Server.js";

interface Call {

	Shape: string;

	Method: string;

	Args: any[];
}

const ExtHostContext: Record<string, { nid: number; sid: string }> = {

	ExtHostAuthentication: { nid: 14, sid: "ExtHostAuthentication" },

	ExtHostCommands: { nid: 15, sid: "ExtHostCommands" },

	ExtHostConfiguration: { nid: 5, sid: "ExtHostConfiguration" },

	ExtHostCustomEditors: { nid: 8, sid: "ExtHostCustomEditors" },

	ExtHostDecorations: { nid: 12, sid: "ExtHostDecorations" },

	ExtHostDebugService: { nid: 9, sid: "ExtHostDebugService" },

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

	ExtHostExtensionService: { nid: 7, sid: "ExtHostExtensionService" },

	ExtHostFileSystemEventService: {
		nid: 20,
		sid: "ExtHostFileSystemEventService",
	},

	ExtHostLanguageFeatures: { nid: 13, sid: "ExtHostLanguageFeatures" },

	ExtHostProgress: { nid: 1, sid: "ExtHostProgress" },

	ExtHostSCM: { nid: 10, sid: "ExtHostSCM" },

	ExtHostStatusBar: { nid: 21, sid: "ExtHostStatusBar" },

	ExtHostTask: { nid: 22, sid: "ExtHostTask" },

	ExtHostTerminalService: { nid: 23, sid: "ExtHostTerminalService" },

	ExtHostTerminalShellIntegration: {
		nid: 24,
		sid: "ExtHostTerminalShellIntegration",
	},

	ExtHostTheming: { nid: 25, sid: "ExtHostTheming" },

	ExtHostTreeViews: { nid: 11, sid: "ExtHostTreeViews" },

	ExtHostWebviewPanels: { nid: 2, sid: "ExtHostWebviewPanels" },

	ExtHostWebviewViews: { nid: 3, sid: "ExtHostWebviewViews" },

	ExtHostWebviews: { nid: 4, sid: "ExtHostWebviews" },

	ExtHostWorkspace: { nid: 6, sid: "ExtHostWorkspace" },
};

function FakeRPC(): { Calls: Call[]; getProxy(Identifier: any): any } {

	const Calls: Call[] = [];

	const Proxies = new Map<string, any>();

	for (const [Shape, Identifier] of Object.entries(ExtHostContext)) {
		Proxies.set(
			Identifier.sid,

			new Proxy(
				{},

				{
					get: (Target: any, Name: string | symbol) => {
						if (
							typeof Name !== "string" ||
							Name.charCodeAt(0) !== 36
						) {
							return Target[Name];
						}

						return async (...Args: any[]) => {
							Calls.push({ Args, Method: Name, Shape });

							return undefined;
						};
					},
				},
			),
		);
	}

	return {
		Calls,

		getProxy: (Identifier: any) => Proxies.get(Identifier.sid),
	};
}

function ShapeOf(Route: any, Payload: any): string {

	return typeof Route?.Shape === "function"
		? Route.Shape(Payload)

		: String(Route?.Shape);
}

function RouteProxyOf(Route: any, Payload: any): string {

	return typeof Route?.Proxy === "function"
		? Route.Proxy(Payload)

		: String(Route?.Proxy);
}

describe("Cocoon reverse bridge", () => {
	it("routes Sky methods to the vanilla ExtHostContext proxies", () => {
		expect(Object.keys(ReverseNotifications).sort()).toEqual([
			"$deltaWorkSpaceFolders",

			"ExtHostCustomEditors$resolveCustomEditor",

			"configuration.change",

			"configuration.changed",

			"progress.cancel",

			"quickInput.onDidAccept",

			"quickInput.onDidChangeActive",

			"quickInput.onDidChangeSelection",

			"quickInput.onDidChangeValue",

			"quickInput.onDidHide",

			"quickInput.onDidTriggerButton",

			"quickInput.onDidTriggerItemButton",

			"quickInput.onItemSelected",

			"tree.releaseDragOperation",

			"webview.dispose",

			"webview.message",

			"webview.viewState",
		]);

		expect(Object.keys(ReverseRequests).sort()).toEqual([
			"$activateByEvent",

			"$deltaExtensions",

			"$prepareCallHierarchyItems",

			"$prepareTypeHierarchyItems",

			"$provideCallHierarchyIncomingCalls",

			"$provideCallHierarchyOutgoingCalls",

			"$provideCodeActions",

			"$provideCodeLenses",

			"$provideCompletionItems",

			"$provideDeclaration",

			"$provideDefinition",

			"$provideDocumentColors",

			"$provideDocumentFormattingEdits",

			"$provideDocumentHighlights",

			"$provideDocumentLinks",

			"$provideDocumentOnDropEdits",

			"$provideDocumentRangeFormattingEdits",

			"$provideDocumentRangeSemanticTokens",

			"$provideDocumentSemanticTokens",

			"$provideDocumentSymbols",

			"$provideEvaluatableExpression",

			"$provideFileDecoration",

			"$provideFoldingRanges",

			"$provideHover",

			"$provideImplementation",

			"$provideInlayHints",

			"$provideInlineCompletions",

			"$provideInlineValues",

			"$provideLinkedEditingRanges",

			"$provideMultiDocumentHighlights",

			"$provideNewSymbolNames",

			"$provideOnTypeFormattingEdits",

			"$providePasteEdits",

			"$provideReferences",

			"$provideRenameEdits",

			"$provideSelectionRanges",

			"$provideSignatureHelp",

			"$provideStructuralDiff",

			"$provideTypeDefinition",

			"$provideTypeHierarchySubtypes",

			"$provideTypeHierarchySupertypes",

			"$provideWorkspaceSymbols",

			"$resolveRenameLocation",

			"ExtHostCustomEditors$onSaveCustomDocument",

			"debug.focusStackFrame",

			"decorations.provide",

			"quickInput.poll",

			"quickInput.resolveInput",

			"quickInput.resolveShow",

			"quickInput.validate",

			"scm.provideArtifactGroups",

			"scm.provideArtifacts",

			"scm.provideHistoryItems",

			"scm.provideOriginalResource",

			"scm.validateInput",

			"test.configureRunProfile",

			"test.expandTest",

			"test.getRelatedCode",

			"test.poll",

			"test.refreshTests",

			"test.runTests",

			"test.startContinuousRun",

			"test.syncTests",

			"tree.handleDrag",

			"tree.handleDrop",

			"uri.handle",

			"webview.deserialize",

			"webview.resolveView",
		]);

		expect(
			ShapeOf(ReverseNotifications["webview.message"], {}),

			"webview.message shape",
		).toBe("ExtHostWebviews");

		expect(
			RouteProxyOf(ReverseNotifications["webview.message"], {}),

			"webview.message method",
		).toBe("$onMessage");

		expect(
			ShapeOf(ReverseNotifications["webview.dispose"], {
				handle: "panel-1",
			}),
		).toBe("ExtHostWebviewPanels");

		expect(
			RouteProxyOf(ReverseNotifications["webview.dispose"], {
				handle: "panel-1",
			}),
		).toBe("$onDidDisposeWebviewPanel");

		expect(
			ShapeOf(ReverseNotifications["webview.dispose"], {
				handle: "view-1",

				viewId: "land.view",
			}),
		).toBe("ExtHostWebviewViews");

		expect(
			RouteProxyOf(ReverseNotifications["webview.dispose"], {
				handle: "view-1",

				viewId: "land.view",
			}),
		).toBe("$disposeWebviewView");

		expect(
			ShapeOf(ReverseNotifications["webview.viewState"], {
				handle: "panel-1",
			}),
		).toBe("ExtHostWebviewPanels");

		expect(
			RouteProxyOf(ReverseNotifications["webview.viewState"], {
				handle: "panel-1",
			}),
		).toBe("$onDidChangeWebviewPanelViewStates");

		expect(
			ShapeOf(ReverseNotifications["webview.viewState"], {
				handle: "view-1",

				viewId: "land.view",
			}),
		).toBe("ExtHostWebviewViews");

		expect(
			RouteProxyOf(ReverseNotifications["webview.viewState"], {
				handle: "view-1",

				viewId: "land.view",
			}),
		).toBe("$onDidChangeWebviewViewVisibility");

		expect(
			ShapeOf(ReverseRequests["webview.resolveView"], {}),

			"webview.resolveView shape",
		).toBe("ExtHostWebviewViews");

		expect(
			RouteProxyOf(ReverseRequests["webview.resolveView"], {}),

			"webview.resolveView method",
		).toBe("$resolveWebviewView");

		expect(
			ShapeOf(ReverseNotifications["progress.cancel"], {}),

			"progress.cancel shape",
		).toBe("ExtHostProgress");

		expect(
			RouteProxyOf(ReverseNotifications["progress.cancel"], {}),

			"progress.cancel method",
		).toBe("$acceptProgressCanceled");

		expect(
			ShapeOf(ReverseNotifications["configuration.changed"], {}),
		).toBe("ExtHostConfiguration");

		expect(
			RouteProxyOf(ReverseNotifications["configuration.changed"], {}),
		).toBe("$acceptConfigurationChanged");

		expect(
			ShapeOf(ReverseNotifications["configuration.change"], {}),
		).toBe("ExtHostConfiguration");

		expect(
			RouteProxyOf(ReverseNotifications["configuration.change"], {}),
		).toBe("$acceptConfigurationChanged");

		expect(
			ShapeOf(ReverseNotifications["$deltaWorkSpaceFolders"], {}),
		).toBe("ExtHostWorkspace");

		expect(
			RouteProxyOf(ReverseNotifications["$deltaWorkSpaceFolders"], {}),
		).toBe("$acceptWorkspaceData");

		expect(
			ShapeOf(ReverseRequests["$activateByEvent"], {}),
		).toBe("ExtHostExtensionService");

		expect(
			RouteProxyOf(ReverseRequests["$activateByEvent"], {}),
		).toBe("$activateByEvent");

		expect(
			ShapeOf(ReverseRequests["$deltaExtensions"], {}),
		).toBe("ExtHostExtensionService");

		expect(
			RouteProxyOf(ReverseRequests["$deltaExtensions"], {}),
		).toBe("$deltaExtensions");

		expect(
			ShapeOf(ReverseNotifications["tree.releaseDragOperation"], {}),
		).toBe("ExtHostTreeViews");

		expect(
			RouteProxyOf(ReverseNotifications["tree.releaseDragOperation"], {}),
		).toBe("$releaseDragOperation");

		expect(
			ShapeOf(ReverseRequests["tree.handleDrag"], {}),
		).toBe("ExtHostTreeViews");

		expect(
			RouteProxyOf(ReverseRequests["tree.handleDrag"], {}),
		).toBe("$handleDrag");

		expect(
			ShapeOf(ReverseRequests["tree.handleDrop"], {}),
		).toBe("ExtHostTreeViews");

		expect(
			RouteProxyOf(ReverseRequests["tree.handleDrop"], {}),
		).toBe("$handleDrop");

		expect(
			ShapeOf(ReverseRequests["scm.provideOriginalResource"], {}),
		).toBe("ExtHostSCM");

		expect(
			RouteProxyOf(ReverseRequests["scm.provideOriginalResource"], {}),
		).toBe("$provideOriginalResource");

		expect(
			ShapeOf(ReverseRequests["scm.provideHistoryItems"], {}),
		).toBe("ExtHostSCM");

		expect(
			RouteProxyOf(ReverseRequests["scm.provideHistoryItems"], {}),
		).toBe("$provideHistoryItems");

		expect(
			ShapeOf(ReverseRequests["scm.provideArtifactGroups"], {}),
		).toBe("ExtHostSCM");

		expect(
			RouteProxyOf(ReverseRequests["scm.provideArtifactGroups"], {}),
		).toBe("$provideArtifactGroups");

		expect(
			ShapeOf(ReverseRequests["scm.provideArtifacts"], {}),
		).toBe("ExtHostSCM");

		expect(
			RouteProxyOf(ReverseRequests["scm.provideArtifacts"], {}),
		).toBe("$provideArtifacts");

		expect(
			ShapeOf(ReverseRequests["scm.validateInput"], {}),
		).toBe("ExtHostSCM");

		expect(
			RouteProxyOf(ReverseRequests["scm.validateInput"], {}),
		).toBe("$validateInput");

		expect(
			ShapeOf(ReverseRequests["webview.deserialize"], {}),
		).toBe("ExtHostWebviewPanels");

		expect(
			RouteProxyOf(ReverseRequests["webview.deserialize"], {}),
		).toBe("$deserializeWebviewPanel");

		expect(
			ShapeOf(
				ReverseRequests["ExtHostCustomEditors$onSaveCustomDocument"],
				{},
			),
		).toBe("ExtHostCustomEditors");

		expect(
			RouteProxyOf(
				ReverseRequests["ExtHostCustomEditors$onSaveCustomDocument"],
				{},
			),
		).toBe("$onSave");

		expect(
			ShapeOf(
				ReverseNotifications["ExtHostCustomEditors$resolveCustomEditor"],
				{},
			),
		).toBe("ExtHostCustomEditors");

		expect(
			RouteProxyOf(
				ReverseNotifications["ExtHostCustomEditors$resolveCustomEditor"],
				{},
			),
		).toBe("$resolveCustomEditor");

		expect(
			ShapeOf(ReverseRequests["debug.focusStackFrame"], {}),
		).toBe("ExtHostDebugService");

		expect(
			RouteProxyOf(ReverseRequests["debug.focusStackFrame"], {}),
		).toBe("$acceptStackFrameFocus");
	});

	it("language-feature routes rebuild Mountain's argument arrays", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		expect(
			await Reverse.Request(
				"$provideHover",

				JSON.stringify([
					5,

					{ $mid: 1, external: "file:///a.ts" },

					{ column: 3, lineNumber: 2 },
				]),
			),
		).toBe("null");

		await Reverse.Request(
			"$provideDocumentColors",

			JSON.stringify([7, { $mid: 1, external: "file:///b.ts" }]),
		);

		await Reverse.Request(
			"$provideCodeActions",

			JSON.stringify([
				3,

				{ $mid: 1, external: "file:///c.ts" },

				{
					endColumn: 5,

					endLineNumber: 2,

					startColumn: 1,

					startLineNumber: 2,
				},

				{ diagnostics: [] },
			]),
		);

		await Reverse.Request(
			"$prepareCallHierarchyItems",

			JSON.stringify([
				9,

				{ $mid: 1, external: "file:///d.ts" },

				{ Character: 4, Line: 2 },
			]),
		);

		await Reverse.Request(
			"$provideFoldingRanges",

			JSON.stringify([4, { $mid: 1, external: "file:///f.ts" }]),
		);

		await Reverse.Request(
			"$provideInlineCompletions",

			JSON.stringify([
				6,

				{ $mid: 1, external: "file:///g.ts" },

				{ character: 2, line: 1 },

				{ triggerKind: 1 },
			]),
		);

		const Uri = (Path: string) => ({
			authority: "",

			fragment: "",

			path: Path,

			query: "",

			scheme: "file",
		});

		const Calls = RPC.Calls;

		expect(Calls[0]!.Shape).toBe("ExtHostLanguageFeatures");

		expect(Calls[0]!.Method).toBe("$provideHover");

		expect(Calls[0]!.Args.slice(0, 3)).toEqual([
			5,

			Uri("/a.ts"),

			{ column: 3, lineNumber: 2 },
		]);

		expect(Calls[0]!.Args[3]).toBeUndefined();

		expect(Calls[0]!.Args[4]).toBe(CancellationTokenStub);

		expect(Calls[1]!.Method).toBe("$provideDocumentColors");

		expect(Calls[1]!.Args).toEqual([7, Uri("/b.ts"), CancellationTokenStub]);

		expect(Calls[2]!.Method).toBe("$provideCodeActions");

		expect(Calls[2]!.Args.slice(0, 4)).toEqual([
			3,

			Uri("/c.ts"),

			{
				endColumn: 5,

				endLineNumber: 2,

				startColumn: 1,

				startLineNumber: 2,
			},

			{ diagnostics: [] },
		]);

		expect(Calls[2]!.Args[4]).toBe(CancellationTokenStub);

		expect(Calls[3]!.Shape).toBe("ExtHostLanguageFeatures");

		expect(Calls[3]!.Method).toBe("$prepareCallHierarchy");

		expect(Calls[3]!.Args).toEqual([
			9,

			Uri("/d.ts"),

			{ column: 4, lineNumber: 2 },

			CancellationTokenStub,
		]);

		expect(Calls[4]!.Method).toBe("$provideFoldingRanges");

		expect(Calls[4]!.Args).toEqual([
			4,

			Uri("/f.ts"),

			{},

			CancellationTokenStub,
		]);

		expect(Calls[5]!.Method).toBe("$provideInlineCompletions");

		expect(Calls[5]!.Args.slice(0, 4)).toEqual([
			6,

			Uri("/g.ts"),

			{ column: 2, lineNumber: 1 },

			{ triggerKind: 1 },
		]);

		expect(Calls[5]!.Args[4]).toBe(CancellationTokenStub);
	});

	it("language-feature semantic-token routes decode VSBuffer replies", async () => {
		const Calls: Call[] = [];

		const Full = new Uint32Array([5, 1, 3, 11, 22, 33]);

		const Range = new Uint32Array([0, 1, 2, 7, 8]);

		const RPC = {
			getProxy: () => ({
				$provideDocumentRangeSemanticTokens: async (...Args: any[]) => {
					Calls.push({
						Args,

						Method: "$provideDocumentRangeSemanticTokens",

						Shape: "ExtHostLanguageFeatures",
					});

					return { buffer: new Uint8Array(Range.buffer) };
				},

				$provideDocumentSemanticTokens: async (...Args: any[]) => {
					Calls.push({
						Args,

						Method: "$provideDocumentSemanticTokens",

						Shape: "ExtHostLanguageFeatures",
					});

					return { buffer: new Uint8Array(Full.buffer) };
				},
			}),
		};

		const Reverse = CreateReverse(RPC, ExtHostContext);

		const FullResult = await Reverse.Request(
			"$provideDocumentSemanticTokens",

			JSON.stringify([5, { $mid: 1, external: "file:///s.ts" }]),
		);

		expect(JSON.parse(FullResult)).toEqual({
			data: [11, 22, 33],

			id: 5,

			type: "full",
		});

		expect(Calls[0]!.Args[2]).toBe(0);

		expect(Calls[0]!.Args[3]).toBe(CancellationTokenStub);

		const RangeResult = await Reverse.Request(
			"$provideDocumentRangeSemanticTokens",

			JSON.stringify([
				5,

				{ $mid: 1, external: "file:///s.ts" },

				{
					endColumn: 2,

					endLineNumber: 1,

					startColumn: 1,

					startLineNumber: 1,
				},
			]),
		);

		expect(JSON.parse(RangeResult)).toEqual({
			data: [7, 8],

			id: 0,

			type: "full",
		});

		expect(Calls[1]!.Args[2]).toEqual({
			endColumn: 2,

			endLineNumber: 1,

			startColumn: 1,

			startLineNumber: 1,
		});

		expect(Calls[1]!.Args[3]).toBe(CancellationTokenStub);
	});

	it("language-feature file decoration batches and unwraps the reply", async () => {
		const Calls: Call[] = [];

		const RPC = {
			getProxy: () => ({
				$provideDecorations: async (...Args: any[]) => {
					Calls.push({
						Args,

						Method: "$provideDecorations",

						Shape: "ExtHostDecorations",
					});

					return { "0": [true, "tip", "M", "#fff"] };
				},
			}),
		};

		const Reverse = CreateReverse(RPC, ExtHostContext);

		const Result = await Reverse.Request(
			"$provideFileDecoration",

			JSON.stringify([4, { $mid: 1, external: "file:///e.ts" }]),
		);

		expect(JSON.parse(Result)).toEqual({
			badge: "M",

			color: "#fff",

			propagate: true,

			tooltip: "tip",
		});

		expect(Calls[0]!.Shape).toBe("ExtHostDecorations");

		expect(Calls[0]!.Method).toBe("$provideDecorations");

		expect(Calls[0]!.Args).toEqual([
			4,

			[
				{
					id: "0",

					uri: {
						authority: "",

						fragment: "",

						path: "/e.ts",

						query: "",

						scheme: "file",
					},
				},
			],

			CancellationTokenStub,
		]);
	});

	it("language-feature routes reject non-array payloads and missing fields", async () => {
		const Reverse = CreateReverse(FakeRPC(), ExtHostContext);

		await expect(
			Reverse.Request("$provideHover", JSON.stringify({ handle: 1 })),
		).rejects.toMatchObject({
			Status: GrpcStatus.InvalidArgument,

			message: "Cocoon:Reverse:InvalidArguments:$provideHover",
		});

		await expect(
			Reverse.Request("$provideDocumentColors", JSON.stringify([])),
		).rejects.toMatchObject({
			Status: GrpcStatus.InvalidArgument,

			message: "Cocoon:Reverse:MissingHandle:$provideDocumentColors",
		});

		await expect(
			Reverse.Request("$provideDocumentColors", JSON.stringify([1])),
		).rejects.toMatchObject({
			Status: GrpcStatus.InvalidArgument,

			message: "Cocoon:Reverse:MissingUri:$provideDocumentColors",
		});
	});

	it("webview.message serializes the message and calls ExtHostWebviews.$onMessage", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		await Reverse.Notification(
			"webview.message",

			JSON.stringify({
				handle: "panel-1",

				message: { type: "ready", value: 3 },
			}),
		);

		await Reverse.Notification(
			"webview.message",

			JSON.stringify({
				handle: "view-1",

				message: "hello",

				viewId: "land.view",
			}),
		);

		expect(RPC.Calls).toEqual([
			{
				Args: ["panel-1", '{"type":"ready","value":3}', { value: [] }],

				Method: "$onMessage",

				Shape: "ExtHostWebviews",
			},

			{
				Args: ["view-1", '"hello"', { value: [] }],

				Method: "$onMessage",

				Shape: "ExtHostWebviews",
			},
		]);
	});

	it("webview.resolveView calls ExtHostWebviewViews.$resolveWebviewView with a cancellation stub", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		const Result = await Reverse.Request(
			"webview.resolveView",

			JSON.stringify({ handle: "view-1", viewId: "land.view" }),
		);

		expect(Result).toBe("null");

		expect(RPC.Calls).toHaveLength(1);

		const Call = RPC.Calls[0]!;

		expect(Call.Shape).toBe("ExtHostWebviewViews");

		expect(Call.Method).toBe("$resolveWebviewView");

		expect(Call.Args.slice(0, 4)).toEqual([
			"view-1",

			"land.view",

			"",

			undefined,
		]);

		expect(Call.Args[4]).toBe(CancellationTokenStub);

		expect(Call.Args[4].isCancellationRequested).toBe(false);

		expect(typeof Call.Args[4].onCancellationRequested).toBe("function");
	});

	it("webview.viewState for panels builds the handle map and converts viewColumn", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		await Reverse.Notification(
			"webview.viewState",

			JSON.stringify({
				active: true,

				handle: "panel-1",

				viewColumn: 1,

				visible: true,
			}),
		);

		expect(RPC.Calls).toEqual([
			{
				Args: [
					{
						"panel-1": { active: true, position: 0, visible: true },
					},
				],

				Method: "$onDidChangeWebviewPanelViewStates",

				Shape: "ExtHostWebviewPanels",
			},
		]);
	});

	it("webview.viewState for a view waits for webview.resolveView", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		await Reverse.Notification(
			"webview.viewState",

			JSON.stringify({
				handle: "view-1",

				viewId: "land.view",

				visible: false,
			}),
		);

		expect(RPC.Calls).toEqual([]);

		await Reverse.Request(
			"webview.resolveView",

			JSON.stringify({ handle: "view-1", viewId: "land.view" }),
		);

		expect(
			RPC.Calls.map((Call) => `${Call.Shape}.${Call.Method}`),
		).toEqual([
			"ExtHostWebviewViews.$resolveWebviewView",

			"ExtHostWebviewViews.$onDidChangeWebviewViewVisibility",
		]);

		expect(RPC.Calls[1]?.Args).toEqual(["view-1", false]);

		await Reverse.Notification(
			"webview.viewState",

			JSON.stringify({
				handle: "view-1",

				viewId: "land.view",

				visible: true,
			}),
		);

		expect(RPC.Calls[2]?.Method).toBe("$onDidChangeWebviewViewVisibility");

		expect(RPC.Calls[2]?.Args).toEqual(["view-1", true]);
	});

	it("webview.dispose routes panels and views to their own dispose methods", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		await Reverse.Notification(
			"webview.dispose",

			JSON.stringify({ handle: "panel-1" }),
		);

		await Reverse.Request(
			"webview.resolveView",

			JSON.stringify({ handle: "view-1", viewId: "land.view" }),
		);

		await Reverse.Notification(
			"webview.dispose",

			JSON.stringify({ handle: "view-1", viewId: "land.view" }),
		);

		expect(
			RPC.Calls.map((Call) => `${Call.Shape}.${Call.Method}`),
		).toEqual([
			"ExtHostWebviewPanels.$onDidDisposeWebviewPanel",

			"ExtHostWebviewViews.$resolveWebviewView",

			"ExtHostWebviewViews.$disposeWebviewView",
		]);
	});

	it("webview.dispose before resolve disposes after resolve", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		await Reverse.Notification(
			"webview.dispose",

			JSON.stringify({ handle: "view-1", viewId: "land.view" }),
		);

		expect(RPC.Calls).toEqual([]);

		await Reverse.Request(
			"webview.resolveView",

			JSON.stringify({ handle: "view-1", viewId: "land.view" }),
		);

		expect(RPC.Calls.map((Call) => Call.Method)).toEqual([
			"$resolveWebviewView",

			"$disposeWebviewView",
		]);
	});

	it("progress.cancel coerces Sky's stringified numeric handle", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		await Reverse.Notification(
			"progress.cancel",

			JSON.stringify({ handle: "7" }),
		);

		await Reverse.Notification(
			"progress.cancel",

			JSON.stringify({ handle: 8 }),
		);

		expect(RPC.Calls).toEqual([
			{
				Args: [7],

				Method: "$acceptProgressCanceled",

				Shape: "ExtHostProgress",
			},

			{
				Args: [8],

				Method: "$acceptProgressCanceled",

				Shape: "ExtHostProgress",
			},
		]);
	});

	it("configuration.changed applies the normalized configuration and change", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		const Configuration = {
			defaults: {
				contents: { editor: { fontSize: 14 } },

				keys: ["editor.fontSize"],

				overrides: [],
			},
		};

		const Change = {
			keys: ["editor.fontSize"],

			overrides: [["typescript", ["editor.tabSize"]]],
		};

		await Reverse.Notification(
			"configuration.changed",

			JSON.stringify({ change: Change, configuration: Configuration }),
		);

		expect(RPC.Calls).toHaveLength(1);

		const Call = RPC.Calls[0]!;

		expect(Call.Shape).toBe("ExtHostConfiguration");

		expect(Call.Method).toBe("$acceptConfigurationChanged");

		expect(Call.Args[1]).toEqual(Change);

		const Data = Call.Args[0];

		expect(Data.defaults.contents).toEqual({
			editor: { fontSize: 14 },
		});

		expect(Data.defaults.keys).toEqual(["editor.fontSize"]);

		for (const Scope of [
			"policy",

			"application",

			"userLocal",

			"userRemote",

			"workspace",
		]) {
			expect(Data[Scope]).toEqual({
				contents: {},

				keys: [],

				overrides: [],
			});
		}

		expect(Data.folders).toEqual([]);

		expect(Data.configurationScopes).toEqual([]);
	});

	it("configuration.change applies full payloads and acknowledges keys-only", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		await Reverse.Notification(
			"configuration.change",

			JSON.stringify({
				affected: ["editor.fontSize"],

				keys: ["editor.fontSize"],
			}),
		);

		expect(RPC.Calls).toEqual([]);

		await Reverse.Notification(
			"configuration.change",

			JSON.stringify({
				configuration: {
					workspace: {
						contents: { "editor.tabSize": 4 },

						keys: ["editor.tabSize"],

						overrides: [],
					},
				},

				keys: ["editor.tabSize"],
			}),
		);

		expect(RPC.Calls).toHaveLength(1);

		expect(RPC.Calls[0]!.Shape).toBe("ExtHostConfiguration");

		expect(RPC.Calls[0]!.Method).toBe("$acceptConfigurationChanged");

		expect(RPC.Calls[0]!.Args[0].workspace.contents).toEqual({
			"editor.tabSize": 4,
		});

		expect(RPC.Calls[0]!.Args[1]).toEqual({
			keys: ["editor.tabSize"],

			overrides: [],
		});
	});

	it("configuration.changed without data or cache is an explicit error", async () => {
		const Reverse = CreateReverse(FakeRPC(), ExtHostContext);

		await expect(
			Reverse.Notification(
				"configuration.changed",

				JSON.stringify({
					change: { keys: ["editor.fontSize"], overrides: [] },
				}),
			),
		).rejects.toMatchObject({
			Status: GrpcStatus.InvalidArgument,

			message:
				"Cocoon:Reverse:MissingConfiguration:configuration.changed",
		});
	});

	it("$deltaWorkSpaceFolders calls ExtHostWorkspace.$acceptWorkspaceData", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		await Reverse.Notification(
			"$deltaWorkSpaceFolders",

			JSON.stringify({
				added: [{ index: 0, name: "a", uri: "file:///a" }],

				removed: [],

				workspace: {
					configuration: "file:///work/ws.code-workspace",

					folders: [{ index: 0, name: "a", uri: "file:///a" }],

					id: "ws-1",

					isUntitled: false,

					name: "Work",

					transient: false,
				},
			}),
		);

		expect(RPC.Calls).toHaveLength(1);

		const Call = RPC.Calls[0]!;

		expect(Call.Shape).toBe("ExtHostWorkspace");

		expect(Call.Method).toBe("$acceptWorkspaceData");

		expect(Call.Args[1]).toBe(1);

		expect(Call.Args[0].id).toBe("ws-1");

		expect(Call.Args[0].configuration).toEqual({
			authority: "",

			fragment: "",

			path: "/work/ws.code-workspace",

			query: "",

			scheme: "file",
		});

		expect(Call.Args[0].folders[0].uri).toEqual({
			authority: "",

			fragment: "",

			path: "/a",

			query: "",

			scheme: "file",
		});
	});

	it("$deltaWorkSpaceFolders applies a workspace-less delta to the cached workspace", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		await Reverse.Notification(
			"$deltaWorkSpaceFolders",

			JSON.stringify({
				added: [],

				removed: [],

				workspace: {
					configuration: null,

					folders: [
						{ index: 0, name: "a", uri: "file:///a" },

						{ index: 1, name: "b", uri: "file:///b" },
					],

					id: "ws-1",

					isUntitled: true,

					name: "Work",

					transient: false,
				},
			}),
		);

		await Reverse.Notification(
			"$deltaWorkSpaceFolders",

			JSON.stringify({
				added: [{ index: 2, name: "c", uri: "file:///c" }],

				removed: [{ index: 0, name: "a", uri: "file:///a" }],
			}),
		);

		expect(RPC.Calls).toHaveLength(2);

		const Data = RPC.Calls[1]!.Args[0];

		expect(Data.id).toBe("ws-1");

		expect(Data.configuration).toBeNull();

		expect(Data.folders.map((Folder: any) => Folder.uri.path)).toEqual([
			"/b",

			"/c",
		]);

		expect(Data.folders.map((Folder: any) => Folder.index)).toEqual([
			0, 1,
		]);
	});

	it("$deltaWorkSpaceFolders with workspace null sends null", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		await Reverse.Notification(
			"$deltaWorkSpaceFolders",

			JSON.stringify({ added: [], removed: [], workspace: null }),
		);

		expect(RPC.Calls).toHaveLength(1);

		expect(RPC.Calls[0]!.Args).toEqual([null, 1]);
	});

	it("$deltaExtensions builds a vanilla delta and calls ExtHostExtensionService", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		const Result = await Reverse.Request(
			"$deltaExtensions",

			JSON.stringify({
				toAdd: [
					{
						activationEvents: ["onStartup"],

						extensionLocation: {
							path: "/ext/alpha",

							scheme: "file",
						},

						identifier: { value: "acme.alpha" },
					},
				],

				toRemove: [
					{ activationEvents: [], identifier: "acme.old" },
				],
			}),
		);

		expect(Result).toBe("null");

		expect(RPC.Calls).toHaveLength(1);

		const Call = RPC.Calls[0]!;

		expect(Call.Shape).toBe("ExtHostExtensionService");

		expect(Call.Method).toBe("$deltaExtensions");

		const Delta = Call.Args[0];

		expect(Delta.addActivationEvents).toEqual({
			"acme.alpha": ["onStartup"],
		});

		expect(Delta.myToAdd).toEqual([
			{ _lower: "acme.alpha", value: "acme.alpha" },
		]);

		expect(Delta.myToRemove).toEqual([
			{ _lower: "acme.old", value: "acme.old" },
		]);

		expect(Delta.toAdd[0].identifier).toEqual({
			_lower: "acme.alpha",

			value: "acme.alpha",
		});

		expect(Delta.toAdd[0].extensionLocation).toEqual({
			authority: "",

			fragment: "",

			path: "/ext/alpha",

			query: "",

			scheme: "file",
		});

		expect(Delta.toRemove).toHaveLength(1);

		expect(Delta.versionId).toBe(0);
	});

	it("$activateByEvent calls ExtHostExtensionService.$activateByEvent", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		expect(
			await Reverse.Request(
				"$activateByEvent",

				JSON.stringify({ activationEvent: "onCommand:foo.bar" }),
			),
		).toBe("null");

		await Reverse.Request(
			"$activateByEvent",

			JSON.stringify({
				activationEvent: "onStartupFinished",

				activationKind: 1,
			}),
		);

		expect(RPC.Calls).toEqual([
			{
				Args: ["onCommand:foo.bar", 0],

				Method: "$activateByEvent",

				Shape: "ExtHostExtensionService",
			},

			{
				Args: ["onStartupFinished", 1],

				Method: "$activateByEvent",

				Shape: "ExtHostExtensionService",
			},
		]);

		await expect(
			Reverse.Request("$activateByEvent", JSON.stringify({})),
		).rejects.toMatchObject({
			Status: GrpcStatus.InvalidArgument,

			message:
				"Cocoon:Reverse:MissingActivationEvent:$activateByEvent",
		});
	});

	it("tree.handleDrag, tree.handleDrop and tree.releaseDragOperation call ExtHostTreeViews", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		expect(
			await Reverse.Request(
				"tree.handleDrag",

				JSON.stringify({
					operationUuid: "op-1",

					sourceTreeItemHandles: ["a", "b"],

					sourceViewId: "view-1",
				}),
			),
		).toBe("null");

		expect(
			await Reverse.Request(
				"tree.handleDrop",

				JSON.stringify({
					destinationViewId: "view-2",

					operationUuid: "op-1",

					requestId: 5,

					sourceTreeItemHandles: ["a"],

					sourceViewId: "view-1",

					targetHandle: "t-1",

					treeDataTransfer: { items: [] },
				}),
			),
		).toBe("null");

		await Reverse.Notification(
			"tree.releaseDragOperation",

			JSON.stringify({ operationUuid: "op-1" }),
		);

		expect(RPC.Calls[0]!.Shape).toBe("ExtHostTreeViews");

		expect(RPC.Calls[0]!.Method).toBe("$handleDrag");

		expect(RPC.Calls[0]!.Args.slice(0, 3)).toEqual([
			"view-1",

			["a", "b"],

			"op-1",
		]);

		expect(RPC.Calls[0]!.Args[3]).toBe(CancellationTokenStub);

		expect(RPC.Calls[1]!.Shape).toBe("ExtHostTreeViews");

		expect(RPC.Calls[1]!.Method).toBe("$handleDrop");

		expect(RPC.Calls[1]!.Args.slice(0, 4)).toEqual([
			"view-2",

			5,

			{ items: [] },

			"t-1",
		]);

		expect(RPC.Calls[1]!.Args[4]).toBe(CancellationTokenStub);

		expect(RPC.Calls[1]!.Args.slice(5)).toEqual([
			"op-1",

			"view-1",

			["a"],
		]);

		expect(RPC.Calls[2]!.Shape).toBe("ExtHostTreeViews");

		expect(RPC.Calls[2]!.Method).toBe("$releaseDragOperation");

		expect(RPC.Calls[2]!.Args).toEqual(["op-1"]);
	});

	it("scm.* routes call ExtHostSCM with normalized payloads", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		expect(
			await Reverse.Request(
				"scm.provideOriginalResource",

				JSON.stringify({ handle: 7, uri: "file:///a" }),
			),
		).toBe("null");

		await Reverse.Request(
			"scm.provideHistoryItems",

			JSON.stringify({ handle: 7, options: { limit: 10 } }),
		);

		await Reverse.Request(
			"scm.provideArtifactGroups",

			JSON.stringify({ handle: 7 }),
		);

		await Reverse.Request(
			"scm.provideArtifacts",

			JSON.stringify({ group: "g1", handle: 7 }),
		);

		await Reverse.Request(
			"scm.validateInput",

			JSON.stringify({ cursorPosition: 3, handle: 7, value: "msg" }),
		);

		expect(RPC.Calls[0]!.Shape).toBe("ExtHostSCM");

		expect(RPC.Calls[0]!.Method).toBe("$provideOriginalResource");

		expect(RPC.Calls[0]!.Args.slice(0, 2)).toEqual([
			7,

			{
				authority: "",

				fragment: "",

				path: "/a",

				query: "",

				scheme: "file",
			},
		]);

		expect(RPC.Calls[0]!.Args[2]).toBe(CancellationTokenStub);

		expect(RPC.Calls[1]!.Shape).toBe("ExtHostSCM");

		expect(RPC.Calls[1]!.Method).toBe("$provideHistoryItems");

		expect(RPC.Calls[1]!.Args.slice(0, 2)).toEqual([7, { limit: 10 }]);

		expect(RPC.Calls[1]!.Args[2]).toBe(CancellationTokenStub);

		expect(RPC.Calls[2]!.Method).toBe("$provideArtifactGroups");

		expect(RPC.Calls[2]!.Args[0]).toBe(7);

		expect(RPC.Calls[2]!.Args[1]).toBe(CancellationTokenStub);

		expect(RPC.Calls[3]!.Method).toBe("$provideArtifacts");

		expect(RPC.Calls[3]!.Args.slice(0, 2)).toEqual([7, "g1"]);

		expect(RPC.Calls[3]!.Args[2]).toBe(CancellationTokenStub);

		expect(RPC.Calls[4]!.Method).toBe("$validateInput");

		expect(RPC.Calls[4]!.Args).toEqual([7, "msg", 3]);
	});

	it("scm.validateInput returns the ext host's validation tuple unchanged", async () => {
		const Result = await CreateReverse(
			{
				getProxy: () => ({
					$validateInput: async () => [{ value: "bad" }, 2],
				}),
			},

			ExtHostContext,
		).Request(
			"scm.validateInput",

			JSON.stringify({ cursorPosition: 1, handle: 7, value: "x" }),
		);

		expect(Result).toBe('[{"value":"bad"},2]');
	});

	it("webview.deserialize calls ExtHostWebviewPanels.$deserializeWebviewPanel", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		const InitData = {
			active: true,

			panelOptions: { retainContextWhenHidden: true },

			state: { count: 2 },

			title: "Restored",

			webviewOptions: { enableScripts: true },
		};

		expect(
			await Reverse.Request(
				"webview.deserialize",

				JSON.stringify({
					handle: "panel-9",

					initData: InitData,

					position: 1,

					viewType: "land.view",
				}),
			),
		).toBe("null");

		expect(RPC.Calls).toEqual([
			{
				Args: ["panel-9", "land.view", InitData, 1],

				Method: "$deserializeWebviewPanel",

				Shape: "ExtHostWebviewPanels",
			},
		]);

		await Reverse.Request(
			"webview.deserialize",

			JSON.stringify({ handle: "panel-10", viewType: "land.view" }),
		);

		expect(RPC.Calls[1]!.Args).toEqual([
			"panel-10",

			"land.view",

			{
				active: false,

				panelOptions: {},

				title: "",

				webviewOptions: {},
			},

			0,
		]);
	});

	it("custom-editor legacy shims map to ExtHostCustomEditors.$onSave and $resolveCustomEditor", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		const Resource = {
			authority: "",

			fragment: "",

			path: "/a.txt",

			query: "",

			scheme: "file",
		};

		expect(
			await Reverse.Request(
				"ExtHostCustomEditors$onSaveCustomDocument",

				JSON.stringify([
					{
						resource: { external: "file:///a.txt" },

						viewType: "land.editor",
					},

					0,
				]),
			),
		).toBe("null");

		await Reverse.Notification(
			"ExtHostCustomEditors$resolveCustomEditor",

			JSON.stringify([
				{ external: "file:///a.txt" },

				"land.editor",

				"panel-3",
			]),
		);

		expect(RPC.Calls[0]!.Shape).toBe("ExtHostCustomEditors");

		expect(RPC.Calls[0]!.Method).toBe("$onSave");

		expect(RPC.Calls[0]!.Args.slice(0, 2)).toEqual([
			Resource,

			"land.editor",
		]);

		expect(RPC.Calls[0]!.Args[2]).toBe(CancellationTokenStub);

		expect(RPC.Calls[1]!.Shape).toBe("ExtHostCustomEditors");

		expect(RPC.Calls[1]!.Method).toBe("$resolveCustomEditor");

		expect(RPC.Calls[1]!.Args.slice(0, 5)).toEqual([
			Resource,

			"panel-3",

			"land.editor",

			{
				active: false,

				contentOptions: {},

				options: {},

				title: "",
			},

			0,
		]);

		expect(RPC.Calls[1]!.Args[5]).toBe(CancellationTokenStub);
	});

	it("debug.focusStackFrame maps focus DTOs and clears on null", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		await Reverse.Request(
			"debug.focusStackFrame",

			JSON.stringify({
				focus: {
					frameId: 3,

					kind: "stackFrame",

					sessionId: "s1",

					threadId: 2,
				},
			}),
		);

		await Reverse.Request(
			"debug.focusStackFrame",

			JSON.stringify({
				focus: { kind: "thread", sessionId: "s1", threadId: 2 },
			}),
		);

		await Reverse.Request(
			"debug.focusStackFrame",

			JSON.stringify({ focus: null }),
		);

		expect(RPC.Calls[0]!.Shape).toBe("ExtHostDebugService");

		expect(RPC.Calls[0]!.Method).toBe("$acceptStackFrameFocus");

		expect(RPC.Calls[0]!.Args).toEqual([
			{
				frameId: 3,

				kind: "stackFrame",

				sessionId: "s1",

				threadId: 2,
			},
		]);

		expect(RPC.Calls[1]!.Args).toEqual([
			{ kind: "thread", sessionId: "s1", threadId: 2 },
		]);

		expect(RPC.Calls[2]!.Args).toEqual([undefined]);
	});

	it("new routes reject missing required fields and invalid focus", async () => {
		const Reverse = CreateReverse(FakeRPC(), ExtHostContext);

		await expect(
			Reverse.Notification(
				"tree.releaseDragOperation",

				JSON.stringify({}),
			),
		).rejects.toMatchObject({
			Status: GrpcStatus.InvalidArgument,

			message:
				"Cocoon:Reverse:MissingOperationUuid:tree.releaseDragOperation",
		});

		await expect(
			Reverse.Request(
				"scm.validateInput",

				JSON.stringify({ value: "x" }),
			),
		).rejects.toMatchObject({
			Status: GrpcStatus.InvalidArgument,

			message: "Cocoon:Reverse:MissingHandle:scm.validateInput",
		});

		await expect(
			Reverse.Request(
				"debug.focusStackFrame",

				JSON.stringify({
					focus: { kind: "stackFrame", sessionId: "s1" },
				}),
			),
		).rejects.toMatchObject({
			Status: GrpcStatus.InvalidArgument,

			message: "Cocoon:Reverse:InvalidFocus:debug.focusStackFrame",
		});
	});

	it("unknown methods answer explicit unmapped errors", async () => {
		const Reverse = CreateReverse(FakeRPC(), ExtHostContext);

		await expect(Reverse.Request("nope", "{}")).rejects.toMatchObject({
			Status: GrpcStatus.NotFound,

			message: "Cocoon:Reverse:UnmappedRequest:nope",
		});

		await expect(
			Reverse.Notification("nope", "{}"),
		).rejects.toMatchObject({
			Status: GrpcStatus.Unimplemented,

			message: "Cocoon:Reverse:UnmappedNotification:nope",
		});
	});

	it("invalid JSON and missing handles are explicit InvalidArgument errors", async () => {
		const Reverse = CreateReverse(FakeRPC(), ExtHostContext);

		await expect(
			Reverse.Notification("webview.message", "{"),
		).rejects.toMatchObject({
			Status: GrpcStatus.InvalidArgument,

			message: "Cocoon:Reverse:InvalidJson:webview.message",
		});

		await expect(
			Reverse.Notification("webview.message", "{}"),
		).rejects.toMatchObject({
			Status: GrpcStatus.InvalidArgument,

			message: "Cocoon:Reverse:MissingHandle:webview.message",
		});
	});

	it("known-method failures are wrapped with the method name", async () => {
		const RPC = {
			getProxy: () => ({
				$resolveWebviewView: async () => {
					throw new Error(
						"No view provider found for 'land.view'",
					);
				},
			}),
		};

		const Reverse = CreateReverse(RPC, ExtHostContext);

		await expect(
			Reverse.Request(
				"webview.resolveView",

				JSON.stringify({ handle: "v", viewId: "land.view" }),
			),
		).rejects.toMatchObject({
			Status: GrpcStatus.Internal,

			message:
				"Cocoon:Reverse:Failed:webview.resolveView:No view provider found for 'land.view'",
		});
	});

	it("extensionHostMessage is not mapped here", () => {
		expect(ReverseNotifications["extensionHostMessage"]).toBeUndefined();

		expect(ReverseRequests["extensionHostMessage"]).toBeUndefined();
	});

	it("CreateReverse rejects a missing RPC", () => {
		expect(() => CreateReverse(undefined, ExtHostContext)).toThrowError(
			"Cocoon:Reverse:Rpc:Unavailable",
		);
	});

	it("RelayMethod maps tree drop-file data to $tree:resolveDropFileData", () => {
		expect(
			RelayMethod(
				"ExtHostRPC/MainThreadTreeViewsShape",

				"$resolveDropFileData",
			),
		).toBe("$tree:resolveDropFileData");
	});
});
