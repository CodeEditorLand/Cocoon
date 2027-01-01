/**
 * # Cocoon/Test/Protocol/ReverseAdapters.test.ts: generated typed reverse route adapters.
 *
 * @module Test/Protocol/ReverseAdapters
 *
 * ## Contract
 *
 * - `ReverseAdapters`: the generated typed adapter projection carries one
 *   marshalling contract row for every generated `ReverseRoutes` row: parameter
 *   names, DTO codec names and derived mode (`Arguments`, `Single`, `Codec`,
 *   `Dynamic` or `Unresolved`). There is no hand pass-through allowlist.
 * - `ReverseRegistry`: the generated adapter rows are the default `Run`
 *   handlers for rows without a hand route (the transparent pass-through set);
 *   the checked-in row metadata matches the generated manifest.
 * - `Run`: positional payload arrays bind by index, named payload objects bind
 *   by parameter name, single-DTO routes accept the whole payload, codec routes
 *   decode through the existing SCM handle/history/path codecs, and absent
 *   optional arguments stay `undefined`.
 *
 * ## Limits
 *
 * - Static test: the proxy is an in-memory double, not a running extension
 *   host.
 */

import { describe, expect, it } from "vitest";

import { ReverseAdapters } from "../../Source/Protocol/Generated/ReverseAdapters.js";
import { ReverseRoutes } from "../../Source/Protocol/Generated/ReverseRoutes.js";
import { ReverseRegistry } from "../../Source/Protocol/Reverse.js";
import CancellationTokenStub from "../../Source/Protocol/Reverse/Core/Value/CancellationTokenStub.js";

/** Builds a minimal reverse state whose proxy records each call as `[Method, ...Arguments]`. */
function CreateState(Shape: string, Calls: unknown[][]): any {
	return {
		ExtHostContext: { [Shape]: 1 },

		RPC: {
			getProxy: () =>
				new Proxy(
					{},

					{
						get:
							(_Target, Method) =>
							(...Arguments: unknown[]) => {
								Calls.push([String(Method), ...Arguments]);

								return Promise.resolve(undefined);
							},
					},
				),
		},
	};
}

describe("generated reverse adapters", () => {
	it("emits one typed marshalling contract row for every generated route row", () => {
		const Manifest = new Set(
			ReverseRoutes.map((Each) => `${Each.Kind}|${Each.Key}`),
		);

		expect(
			ReverseAdapters.map((Each) => `${Each.Kind}|${Each.Key}`).sort(),

			"adapter rows equal generated route rows",
		).toEqual([...Manifest].sort());

		for (const Row of ReverseAdapters) {
			const Route = ReverseRoutes.find(
				(Each) => Each.Key === Row.Key && Each.Kind === Row.Kind,
			);

			expect(Route, `${Row.Key} manifest row`).toBeDefined();

			expect(Row.Shape, `${Row.Key} shape`).toBe(Route?.Shape);

			expect(Row.Proxy, `${Row.Key} proxy`).toBe(Route?.Proxy);

			expect(Row.Parameters.length, `${Row.Key} codecs`).toBe(
				Row.Codecs.length,
			);

			expect(
				["Arguments", "Single", "Codec", "Dynamic", "Unresolved"],

				`${Row.Key} mode`,
			).toContain(Row.Mode);

			const Live =
				Row.Kind === "Request"
					? ReverseRegistry.Requests[Row.Key]
					: ReverseRegistry.Notifications[Row.Key];

			expect(Live, `${Row.Key} bound route`).toBeDefined();

			expect(Live?.Kind, `${Row.Key} kind`).toBe(Row.Kind);

			if (Row.Mode === "Dynamic" || Row.Mode === "Unresolved") continue;

			expect(Live?.Shape, `${Row.Key} live shape`).toBe(Row.Shape);

			expect(Live?.Proxy, `${Row.Key} live proxy`).toBe(Row.Proxy);
		}

		expect(
			ReverseAdapters.find((Each) => Each.Key === "$findExecutable")
				?.Parameters,
		).toEqual(["command", "cwd", "paths"]);

		expect(
			ReverseAdapters.find((Each) => Each.Key === "$resolveMcpLaunch")
				?.Parameters,
		).toEqual(["collectionId", "label"]);

		expect(
			ReverseAdapters.find(
				(Each) => Each.Key === "ExtHostChatSkills$invokeTool",
			),
		).toMatchObject({
			Codecs: ["Value", "Token"],

			Mode: "Single",

			Parameters: ["dto", "token"],
		});

		expect(
			ReverseAdapters.find(
				(Each) => Each.Key === "scm.provideHistoryItemChanges",
			),
		).toMatchObject({
			Codecs: [
				"SCMHandle",
				"SCMHistoryItemID",
				"SCMHistoryParentID",
				"Token",
			],

			Mode: "Codec",

			Parameters: [
				"sourceControlHandle",
				"historyItemId",
				"historyItemParentId",
				"token",
			],
		});

		expect(
			ReverseAdapters.find((Each) => Each.Key === "$stopMcp"),

			"primitive single parameter stays in Arguments mode",
		).toMatchObject({
			Codecs: ["Value"],

			Mode: "Arguments",

			Parameters: ["id"],
		});
	});

	it("decodes positional and named payloads through the generated route", async () => {
		const Calls: unknown[][] = [];

		const State: any = {
			ExtHostContext: { ExtHostTask: 1 },

			RPC: {
				getProxy: () => ({
					$findExecutable: (...Arguments: unknown[]) => {
						Calls.push(Arguments);

						return Promise.resolve("/usr/bin/node");
					},

					$jsonTasksSupported: () => {
						Calls.push([]);

						return Promise.resolve(true);
					},
				}),
			},
		};

		const Named = ReverseRegistry.Requests["$findExecutable"];

		const Positional =
			ReverseRegistry.Requests["ExtHostTask$findExecutable"];

		expect(Named).toBeDefined();

		expect(Positional).toBeDefined();

		expect(
			await Named?.Run(
				{ command: "node", cwd: "/workspace", paths: ["/usr/bin"] },

				State,
			),
		).toBe("/usr/bin/node");

		expect(
			await Positional?.Run(["node", "/workspace", ["/usr/bin"]], State),
		).toBe("/usr/bin/node");

		expect(
			await ReverseRegistry.Requests["$jsonTasksSupported"]?.Run(
				{},

				State,
			),
		).toBe(true);

		expect(Calls).toEqual([
			["node", "/workspace", ["/usr/bin"]],

			["node", "/workspace", ["/usr/bin"]],

			[],
		]);
	});

	it("calls zero-argument pass-through routes with no arguments", async () => {
		const Calls: unknown[][] = [];

		const Workspace = CreateState("ExtHostWorkspace", Calls);

		await ReverseRegistry.Notifications["$onDidGrantWorkspaceTrust"]?.Run(
			{},

			Workspace,
		);

		await ReverseRegistry.Notifications[
			"ExtHostWorkspace$onDidChangeWorkspaceTrustedFolders"
		]?.Run({ ignored: true }, Workspace);

		await ReverseRegistry.Requests["test.syncTests"]?.Run(
			{},

			CreateState("ExtHostTesting", Calls),
		);

		await ReverseRegistry.Requests[
			"$waitForInitialCollectionProviders"
		]?.Run(
			[],

			CreateState("ExtHostMcp", Calls),
		);

		expect(Calls).toEqual([
			["$onDidGrantWorkspaceTrust"],

			["$onDidChangeWorkspaceTrustedFolders"],

			["$syncTests"],

			["$waitForInitialCollectionProviders"],
		]);
	});

	it("binds strict positional and named MCP trust payloads", async () => {
		const Calls: unknown[][] = [];

		const State = CreateState("ExtHostMcp", Calls);

		await ReverseRegistry.Notifications["$sendMessage"]?.Run(
			{ id: 7, message: "hello" },

			State,
		);

		await ReverseRegistry.Notifications["ExtHostMcp$stopMcp"]?.Run(
			[9],

			State,
		);

		await ReverseRegistry.Requests["$resolveMcpLaunch"]?.Run(
			["c1", "Label"],

			State,
		);

		expect(Calls).toEqual([
			["$sendMessage", 7, "hello"],

			["$stopMcp", 9],

			["$resolveMcpLaunch", "c1", "Label"],
		]);
	});

	it("passes single-DTO payloads through the generated Single mode", async () => {
		const Calls: unknown[][] = [];

		const TaskState = CreateState("ExtHostTask", Calls);

		await ReverseRegistry.Notifications[
			"$onDidStartTaskProblemMatchers"
		]?.Run({ execution: { id: "t" } }, TaskState);

		await ReverseRegistry.Notifications[
			"ExtHostTaskService$onDidEndTaskProblemMatchers"
		]?.Run([{ execution: { id: "t" }, hasErrors: true }], TaskState);

		await ReverseRegistry.Requests["ExtHostChatSkills$invokeTool"]?.Run(
			{ dto: { toolId: "tool" } },

			CreateState("ExtHostLanguageModelTools", Calls),
		);

		expect(Calls).toEqual([
			["$onDidStartTaskProblemMatchers", { execution: { id: "t" } }],

			[
				"$onDidEndTaskProblemMatchers",

				{ execution: { id: "t" }, hasErrors: true },
			],

			["$invokeTool", { toolId: "tool" }, CancellationTokenStub],
		]);
	});

	it("decodes SCM history payloads through the generated codec mode", async () => {
		const Calls: unknown[][] = [];

		const State = CreateState("ExtHostSCM", Calls);

		await ReverseRegistry.Requests["scm.provideHistoryItemChanges"]?.Run(
			{ handle: 7, historyItemID: "h1" },

			State,
		);

		await ReverseRegistry.Requests[
			"ExtHostSCM$provideHistoryItemRefs"
		]?.Run(
			{ handle: "7", historyItemRefs: ["r1"] },

			State,
		);

		await ReverseRegistry.Requests[
			"scm.resolveHistoryItemChangeRangeChatContext"
		]?.Run({ handle: 7, historyItemID: "h1", path: "a.ts" }, State);

		expect(Calls).toEqual([
			[
				"$provideHistoryItemChanges",

				7,

				"h1",

				undefined,

				CancellationTokenStub,
			],

			["$provideHistoryItemRefs", 7, ["r1"], CancellationTokenStub],

			[
				"$resolveHistoryItemChangeRangeChatContext",

				7,

				"h1",

				undefined,

				"a.ts",

				CancellationTokenStub,
			],
		]);

		await expect(
			ReverseRegistry.Requests["scm.resolveHistoryItem"]!.Run({}, State),
		).rejects.toThrow(
			"Cocoon:Reverse:MissingHandle:scm.resolveHistoryItem",
		);

		await expect(
			ReverseRegistry.Requests["ExtHostSCM$resolveHistoryItem"]!.Run(
				{ handle: 7 },

				State,
			),
		).rejects.toThrow(
			"Cocoon:Reverse:MissingHistoryItemID:scm.resolveHistoryItem",
		);

		await expect(
			ReverseRegistry.Requests[
				"ExtHostSCM$resolveHistoryItemChangeRangeChatContext"
			]!.Run({ handle: 7, historyItemID: "h1" }, State),
		).rejects.toThrow(
			"Cocoon:Reverse:MissingPath:scm.resolveHistoryItemChangeRangeChatContext",
		);
	});
});
