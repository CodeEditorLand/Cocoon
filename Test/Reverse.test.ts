/**
 * # Cocoon/Test/Reverse.test.ts: Mountain/Sky reverse bridge gate.
 *
 * @module Test/Reverse
 *
 * ## Contract
 *
 * - `routes Sky methods to the vanilla ExtHostContext proxies`: the tables
 *   contain exactly `$deltaWorkSpaceFolders`, `configuration.change`,
 *   `configuration.changed`, `webview.message`, `webview.dispose`,
 *   `webview.viewState`, `progress.cancel` (notifications) and
 *   `$activateByEvent`, `$deltaExtensions`, `webview.resolveView` (requests),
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
 *   `ExtHostExtensionService.$deltaExtensions`.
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
 * - `unknown methods, invalid JSON and missing handles are explicit errors`:
 *   unmapped request/notification names answer
 *   `Cocoon:Reverse:UnmappedRequest/Notification:<method>`, bad JSON answers
 *   `Cocoon:Reverse:InvalidJson:<method>`, missing handles answer
 *   `Cocoon:Reverse:MissingHandle:<method>`, and ext-host failures are wrapped
 *   as `Cocoon:Reverse:Failed:<method>:<detail>`.
 * - `extensionHostMessage is not mapped here`: `Main.ts` keeps forwarding it
 *   raw to the ext-host sink.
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

import { GrpcStatus } from "../Source/Protocol/Server.js";

interface Call {

	Shape: string;

	Method: string;

	Args: any[];
}

const ExtHostContext: Record<string, { nid: number; sid: string }> = {

	ExtHostConfiguration: { nid: 5, sid: "ExtHostConfiguration" },

	ExtHostExtensionService: { nid: 7, sid: "ExtHostExtensionService" },

	ExtHostProgress: { nid: 1, sid: "ExtHostProgress" },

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

			"configuration.change",

			"configuration.changed",

			"progress.cancel",

			"webview.dispose",

			"webview.message",

			"webview.viewState",
		]);

		expect(Object.keys(ReverseRequests).sort()).toEqual([
			"$activateByEvent",

			"$deltaExtensions",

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
});
