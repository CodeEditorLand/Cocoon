/**
 * # Cocoon/Test/ReverseDefaults.test.ts: reverse defaults, decoration batching, lifecycle and Relay helpers
 *
 * @module Test/ReverseDefaults
 *
 * ## Contract
 *
 * - `webview.message` with a plain message keeps the empty buffer wrapper
 *   `{ value: [] }` as the third `$onMessage` argument.
 * - `$shutdown`, `extensionHost.close` and `extensionHost.reload` reject with
 *   `Cocoon:Reverse:Shutdown:Unavailable:<method>` when the RPC has no
 *   underlying protocol; with a protocol they send the Terminate frame.
 * - `$provideFileDecoration` batches one URI per id (`"0"`, `"1"`, ...), keeps
 *   the single-URI reply shape, and returns an ordered array with `null` for
 *   missing multi-URI entries.
 * - `decorations.provide` with no URI rejects
 *   `Cocoon:Reverse:MissingUri:decorations.provide`.
 * - `EncodeWebviewPostMessage` encodes every buffer argument as base64;
 *   `DecodeDropFileData` revives buffers through a `VSBuffer` class and
 *   rejects malformed input instead of returning raw JSON; malformed quick
 *   input calls reject with `Relay:QuickInput:*`.
 * - `ResetRelayState` clears the captured decoration/URI/task providers, the
 *   queued quick-input and testing events, and resolves pending `$show`
 *   promises as dismissed.
 * - `$onDidChangeBreakpoints` and `ExtHostDebugService$acceptBreakpointsDelta`
 *   normalize breakpoint records to the vanilla `IBreakpointsDelta`.
 * - `ExtHostDebugService$acceptDebugSessionActiveChanged` and
 *   `ExtHostDebugService$acceptDebugSessionCustomEvent` (plus their
 *   `ExtHostDebug$*` aliases) forward the session DTO and event envelope.
 * - `MUST` fail on any violation; no silent skip.
 *
 * ## Limits
 *
 * - Uses fake RPC proxies and a fake `VSBuffer` class; the real Rest workbench
 *   modules and a live gRPC transport are not loaded.
 */

import { describe, expect, it } from "vitest";

import {
	CancellationTokenStub,
	CreateReverse,
} from "../Source/Protocol/Reverse.js";

import {
	DecodeDropFileData,
	DecorationProviderEntries,
	EncodeWebviewPostMessage,
	InterceptMainThreadCall,
	ResetRelayState,
	TaskProviderEntries,
	UriHandlerEntries,
	WaitForQuickInputEvents,
	WaitForTestEvents,
} from "../Source/Protocol/Relay.js";

import {
	AbortExtensionHostTermination,
	BeginExtensionHostTermination,
	ExtensionHostLifecycleSnapshot,
	IsExtensionHostTerminating,
	ResetExtensionHostLifecycle,
} from "../Source/Protocol/ReverseDefaults.js";

interface Call {
	Shape: string;

	Method: string;

	Args: any[];
}

const ExtHostContext: Record<string, { nid: number; sid: string }> = {
	ExtHostDebugService: { nid: 9, sid: "ExtHostDebugService" },

	ExtHostDecorations: { nid: 12, sid: "ExtHostDecorations" },

	ExtHostLanguageFeatures: { nid: 13, sid: "ExtHostLanguageFeatures" },

	ExtHostWebviews: { nid: 4, sid: "ExtHostWebviews" },
};

function FakeRPC(Reply?: any): {
	Calls: Call[];

	getProxy(Identifier: any): any;
} {
	const Calls: Call[] = [];

	const Proxies = new Map<string, any>();

	for (const [, Identifier] of Object.entries(ExtHostContext)) {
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
							Calls.push({
								Args,

								Method: Name,

								Shape: Identifier.sid,
							});

							return Reply;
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

const Uri = {
	authority: "",

	fragment: "",

	path: "/a",

	query: "",

	scheme: "file",
};

describe("reverse defaults and helpers", () => {
	it("plain webview.message keeps the empty buffer wrapper", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		await Reverse.Notification(
			"webview.message",

			JSON.stringify({ handle: "panel-1", message: "hi" }),
		);

		expect(RPC.Calls).toHaveLength(1);

		expect(RPC.Calls[0]!.Shape).toBe("ExtHostWebviews");

		expect(RPC.Calls[0]!.Method).toBe("$onMessage");

		expect(RPC.Calls[0]!.Args).toEqual(["panel-1", '"hi"', { value: [] }]);
	});

	it("lifecycle notifications report unavailable without a protocol", async () => {
		for (const Method of [
			"$shutdown",

			"extensionHost.close",

			"extensionHost.reload",
		]) {
			const Reverse = CreateReverse(FakeRPC(), ExtHostContext);

			await expect(
				Reverse.Notification(Method, "{}"),
			).rejects.toMatchObject({
				message: `Cocoon:Reverse:Shutdown:Unavailable:${Method}`,
			});
		}
	});

	it("lifecycle termination is CheckOnce and duplicate requests are suppressed", () => {
		ResetExtensionHostLifecycle();

		expect(BeginExtensionHostTermination("$shutdown", "s1")).toBe(true);

		expect(IsExtensionHostTerminating()).toBe(true);

		expect(BeginExtensionHostTermination("$shutdown", "s1")).toBe(false);

		expect(BeginExtensionHostTermination("extensionHost.reload")).toBe(
			false,
		);

		expect(ExtensionHostLifecycleSnapshot()).toMatchObject({
			Method: "$shutdown",

			SessionId: "s1",

			State: "ShutdownRequested",
		});

		AbortExtensionHostTermination();

		expect(IsExtensionHostTerminating()).toBe(false);

		expect(BeginExtensionHostTermination("extensionHost.reload")).toBe(
			true,
		);

		expect(ExtensionHostLifecycleSnapshot()).toMatchObject({
			Method: "extensionHost.reload",

			State: "Reloading",
		});

		ResetExtensionHostLifecycle();
	});

	it("batches decoration resources and keeps the single-URI reply", async () => {
		const Reply = { "0": [true, "tip", "!", "red"] };

		const SingleRPC = FakeRPC(Reply);

		const Single = CreateReverse(SingleRPC, ExtHostContext);

		const SingleResult = await Single.Request(
			"$provideFileDecoration",

			JSON.stringify([7, Uri]),
		);

		expect(SingleResult).toEqual({
			badge: "!",

			color: "red",

			propagate: true,

			tooltip: "tip",
		});

		expect(SingleRPC.Calls[0]!.Args).toEqual([
			7,

			[{ id: "0", uri: Uri }],

			CancellationTokenStub,
		]);

		const MultiRPC = FakeRPC(Reply);

		const Multi = CreateReverse(MultiRPC, ExtHostContext);

		const MultiResult = await Multi.Request(
			"$provideFileDecoration",

			JSON.stringify([7, Uri, Uri]),
		);

		expect(MultiResult).toEqual([
			{
				badge: "!",

				color: "red",

				propagate: true,

				tooltip: "tip",
			},

			null,
		]);

		expect(MultiRPC.Calls[0]!.Args).toEqual([
			7,

			[
				{ id: "0", uri: Uri },

				{ id: "1", uri: Uri },
			],

			CancellationTokenStub,
		]);
	});

	it("decorations.provide with no URI rejects MissingUri", async () => {
		const Reverse = CreateReverse(FakeRPC(), ExtHostContext);

		await expect(
			Reverse.Request("decorations.provide", JSON.stringify({})),
		).rejects.toMatchObject({
			message: "Cocoon:Reverse:MissingUri:decorations.provide",
		});
	});

	it("encodes webview post-message buffers as base64", () => {
		expect(
			EncodeWebviewPostMessage([
				"panel-1",

				{ type: "x" },

				[1, 2, 3],

				new Uint8Array([4, 5]),
			]),
		).toEqual({
			buffers: ["AQID", "BAU="],

			handle: "panel-1",

			message: { type: "x" },
		});
	});

	it("revives drop-file data through VSBuffer and rejects malformed input", async () => {
		const FakeVSBuffer = {
			wrap: (Bytes: Uint8Array) => ({ Bytes }),
		};

		expect(await DecodeDropFileData(null, FakeVSBuffer)).toBeNull();

		expect(
			await DecodeDropFileData(undefined, FakeVSBuffer),
		).toBeUndefined();

		const Decoded: any = await DecodeDropFileData(
			{ buffer: [7, 8] },

			FakeVSBuffer,
		);

		expect(Array.from(Decoded.Bytes)).toEqual([7, 8]);

		await expect(DecodeDropFileData(42, FakeVSBuffer)).rejects.toThrow(
			"Relay:DropFileData:InvalidBuffer",
		);
	});

	it("rejects malformed quick-input calls with Relay:QuickInput errors", async () => {
		const Cases: Array<[string, any[], string]> = [
			["$show", ["bad"], "Relay:QuickInput:InvalidInstance:show"],

			["$show", [1], "Relay:QuickInput:MissingOptions:show"],

			[
				"$setItems",
				[1, "not-array"],
				"Relay:QuickInput:InvalidItems:setItems",
			],

			["$setError", [1], "Relay:QuickInput:MissingError:setError"],

			[
				"$createOrUpdate",
				[null],
				"Relay:QuickInput:MissingParams:createOrUpdate",
			],

			["$dispose", ["bad"], "Relay:QuickInput:InvalidInstance:dispose"],
		];

		for (const [Method, Args, Expected] of Cases) {
			const Result = InterceptMainThreadCall(
				"ExtHostRPC/MainThreadQuickOpenShape",

				Method,

				Args,
			);

			expect(Result?.Handled, `${Method} handled`).toBe(true);

			await expect(Result?.Value, `${Method} rejection`).rejects.toThrow(
				Expected,
			);
		}
	});

	it("ResetRelayState clears provider captures and pending quick input", async () => {
		ResetRelayState();

		InterceptMainThreadCall(
			"ExtHostRPC/MainThreadDecorationsShape",

			"$registerDecorationProvider",

			[11, "Decorations"],
		);

		InterceptMainThreadCall(
			"ExtHostRPC/MainThreadUrlsShape",

			"$registerUriHandler",

			[12, { value: "acme.land" }, "Acme"],
		);

		InterceptMainThreadCall(
			"ExtHostRPC/MainThreadTaskShape",

			"$registerTaskProvider",

			[13, "npm"],
		);

		InterceptMainThreadCall(
			"ExtHostRPC/MainThreadTestingShape",

			"$registerTestController",

			["ctrl", "Controller", 0],
		);

		const Show = InterceptMainThreadCall(
			"ExtHostRPC/MainThreadQuickOpenShape",

			"$show",

			[14, { title: "Pick" }],
		);

		expect(Show?.Handled).toBe(true);

		expect(DecorationProviderEntries()).toHaveLength(1);

		expect(UriHandlerEntries()).toHaveLength(1);

		expect(TaskProviderEntries()).toHaveLength(1);

		const Pending = Show?.Value as Promise<any>;

		ResetRelayState();

		expect(DecorationProviderEntries()).toEqual([]);

		expect(UriHandlerEntries()).toEqual([]);

		expect(TaskProviderEntries()).toEqual([]);

		await expect(Pending).resolves.toBeUndefined();

		await expect(WaitForQuickInputEvents(0)).resolves.toEqual([]);

		await expect(WaitForTestEvents(0)).resolves.toEqual([]);
	});

	it("breakpoint change notifications normalize to acceptBreakpointsDelta", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		await Reverse.Notification(
			"$onDidChangeBreakpoints",

			JSON.stringify({
				added: [
					{
						column: 3,
						id: "bp1",
						lineNumber: 2,
						uri: "file:///a.ts",
					},
				],
				removed: ["bp2"],
			}),
		);

		await Reverse.Notification(
			"ExtHostDebugService$acceptBreakpointsDelta",

			JSON.stringify({
				changed: [
					{
						column: 5,
						id: "bp3",
						lineNumber: 4,
						uri: "file:///b.ts",
					},
				],
			}),
		);

		expect(RPC.Calls).toHaveLength(2);

		expect(RPC.Calls[0]!.Shape).toBe("ExtHostDebugService");

		expect(RPC.Calls[0]!.Method).toBe("$acceptBreakpointsDelta");

		expect(RPC.Calls[0]!.Args).toEqual([
			{
				added: [
					{
						character: 2,
						enabled: true,
						id: "bp1",
						line: 1,
						type: "source",
						uri: {
							authority: "",
							fragment: "",
							path: "/a.ts",
							query: "",
							scheme: "file",
						},
					},
				],
				removed: ["bp2"],
			},
		]);

		expect(RPC.Calls[1]!.Args).toEqual([
			{
				changed: [
					{
						character: 4,
						enabled: true,
						id: "bp3",
						line: 3,
						type: "source",
						uri: {
							authority: "",
							fragment: "",
							path: "/b.ts",
							query: "",
							scheme: "file",
						},
					},
				],
			},
		]);
	});

	it("debug session activity notifications forward session DTOs and events", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		await Reverse.Notification(
			"ExtHostDebugService$acceptDebugSessionActiveChanged",

			JSON.stringify([
				{
					folderUri: "file:///w",
					id: "s1",
					name: "Run",
					type: "node",
				},
			]),
		);

		await Reverse.Notification(
			"ExtHostDebug$onDidReceiveDebugSessionCustomEvent",

			JSON.stringify([
				{ id: "s1" },

				{ body: { x: 1 }, event: "telemetry" },
			]),
		);

		expect(RPC.Calls).toHaveLength(2);

		expect(RPC.Calls[0]!.Shape).toBe("ExtHostDebugService");

		expect(RPC.Calls[0]!.Method).toBe("$acceptDebugSessionActiveChanged");

		expect(RPC.Calls[0]!.Args).toEqual([
			{
				folderUri: {
					authority: "",
					fragment: "",
					path: "/w",
					query: "",
					scheme: "file",
				},
				id: "s1",
				name: "Run",
				type: "node",
			},
		]);

		expect(RPC.Calls[1]!.Shape).toBe("ExtHostDebugService");

		expect(RPC.Calls[1]!.Method).toBe("$acceptDebugSessionCustomEvent");

		expect(RPC.Calls[1]!.Args).toEqual([
			{ id: "s1" },

			{ body: { x: 1 }, event: "telemetry" },
		]);
	});
});
