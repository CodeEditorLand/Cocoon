/**
 * # Cocoon/Test/Protocol/ReverseAdapters.test.ts: generated typed reverse route adapters.
 *
 * @module Test/Protocol/ReverseAdapters
 *
 * ## Contract
 *
 * - `ReverseAdapters`: the generated typed adapter projection carries the
 *   parameter names, DTO codec names and decoding mode for every migrated
 *   pass-through route.
 * - `ReverseNotifications` / `ReverseRequests`: the migrated pass-through
 *   routes are served by the generated adapters in the live reverse tables with
 *   the same metadata as the generated manifest rows.
 * - `Run`: positional payload arrays bind by index, named payload objects bind
 *   by parameter name, single-DTO routes fall back to the whole payload, codec
 *   routes decode through the existing SCM handle/history/path codecs, and
 *   absent optional arguments stay `undefined`.
 *
 * ## Limits
 *
 * - Static test: the proxy is an in-memory double, not a running extension
 *   host.
 */

import { describe, expect, it } from "vitest";

import { ReverseAdapters } from "../../Source/Protocol/Generated/ReverseAdapters.js";

import { ReverseRoutes } from "../../Source/Protocol/Generated/ReverseRoutes.js";

import {
	ReverseNotifications,
	ReverseRequests,
} from "../../Source/Protocol/Reverse.js";

import CancellationTokenStub from "../../Source/Protocol/Reverse/Core/Value/CancellationTokenStub.js";

const Migrated = [
	"$extensionTestsExecute",

	"$findExecutable",

	"$jsonTasksSupported",

	"$onDidChangeWorkspaceTrustedFolders",

	"$onDidEndTaskProblemMatchers",

	"$onDidGrantWorkspaceTrust",

	"$onDidLockScreen",

	"$onDidResume",

	"$onDidStartTaskProblemMatchers",

	"$onDidSuspend",

	"$onDidUnlockScreen",

	"$onWillShutdown",

	"$resolveMcpLaunch",

	"$sendMessage",

	"$stopMcp",

	"$waitForInitialCollectionProviders",

	"ExtHostChatProvider$onChatModelsChange",

	"ExtHostChatSkills$invokeTool",

	"ExtHostLanguageModelTools$invokeTool",

	"ExtHostMcp$resolveMcpLaunch",

	"ExtHostMcp$sendMessage",

	"ExtHostMcp$stopMcp",

	"ExtHostMcp$waitForInitialCollectionProviders",

	"ExtHostPower$onDidLockScreen",

	"ExtHostPower$onDidResume",

	"ExtHostPower$onDidSuspend",

	"ExtHostPower$onDidUnlockScreen",

	"ExtHostPower$onWillShutdown",

	"ExtHostSCM$provideHistoryItemChanges",

	"ExtHostSCM$provideHistoryItemRefs",

	"ExtHostSCM$resolveHistoryItem",

	"ExtHostSCM$resolveHistoryItemChangeRangeChatContext",

	"ExtHostSCM$resolveHistoryItemChatContext",

	"ExtHostSCM$resolveHistoryItemRefsCommonAncestor",

	"ExtHostTask$findExecutable",

	"ExtHostTask$jsonTasksSupported",

	"ExtHostTask$onDidEndTaskProblemMatchers",

	"ExtHostTask$onDidStartTaskProblemMatchers",

	"ExtHostTaskService$findExecutable",

	"ExtHostTaskService$jsonTasksSupported",

	"ExtHostTaskService$onDidEndTaskProblemMatchers",

	"ExtHostTaskService$onDidStartTaskProblemMatchers",

	"ExtHostWorkspace$onDidChangeWorkspaceTrustedFolders",

	"ExtHostWorkspace$onDidGrantWorkspaceTrust",

	"scm.provideHistoryItemChanges",

	"scm.provideHistoryItemRefs",

	"scm.resolveHistoryItem",

	"scm.resolveHistoryItemChangeRangeChatContext",

	"scm.resolveHistoryItemChatContext",

	"scm.resolveHistoryItemRefsCommonAncestor",

	"test.syncTests",
];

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
	it("emits one typed adapter per migrated pass-through route", () => {
		expect(ReverseAdapters.map((Each) => Each.Key).sort()).toEqual(
			[...Migrated].sort(),
		);

		for (const Row of ReverseAdapters) {
			const Manifest = ReverseRoutes.find(
				(Each) => Each.Key === Row.Key && Each.Kind === Row.Kind,
			);

			expect(Manifest, `${Row.Key} manifest row`).toBeDefined();

			expect(Row.Shape, `${Row.Key} shape`).toBe(Manifest?.Shape);

			expect(Row.Proxy, `${Row.Key} proxy`).toBe(Manifest?.Proxy);

			expect(Row.Parameters.length, `${Row.Key} codecs`).toBe(
				Row.Codecs.length,
			);

			expect(
				["Arguments", "Single", "Codec"],

				`${Row.Key} mode`,
			).toContain(Row.Mode);

			const Live =
				Row.Kind === "Request"
					? ReverseRequests[Row.Key]
					: ReverseNotifications[Row.Key];

			expect(Live, `${Row.Key} live route`).toBeDefined();

			expect(Live?.Kind, `${Row.Key} kind`).toBe(Row.Kind);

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

		const Named = ReverseRequests["$findExecutable"];

		const Positional = ReverseRequests["ExtHostTask$findExecutable"];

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
			await ReverseRequests["$jsonTasksSupported"]?.Run({}, State),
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

		await ReverseNotifications["$onDidGrantWorkspaceTrust"]?.Run(
			{},

			Workspace,
		);

		await ReverseNotifications[
			"ExtHostWorkspace$onDidChangeWorkspaceTrustedFolders"
		]?.Run({ ignored: true }, Workspace);

		const Testing = CreateState("ExtHostTesting", Calls);

		await ReverseRequests["test.syncTests"]?.Run({}, Testing);

		const Mcp = CreateState("ExtHostMcp", Calls);

		await ReverseRequests["$waitForInitialCollectionProviders"]?.Run(
			[],

			Mcp,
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

		await ReverseNotifications["$sendMessage"]?.Run(
			{ id: 7, message: "hello" },

			State,
		);

		await ReverseNotifications["ExtHostMcp$stopMcp"]?.Run([9], State);

		await ReverseRequests["$resolveMcpLaunch"]?.Run(["c1", "Label"], State);

		expect(Calls).toEqual([
			["$sendMessage", 7, "hello"],

			["$stopMcp", 9],

			["$resolveMcpLaunch", "c1", "Label"],
		]);
	});

	it("passes single-DTO payloads through the generated Single mode", async () => {
		const Calls: unknown[][] = [];

		const TaskState = CreateState("ExtHostTask", Calls);

		await ReverseNotifications["$onDidStartTaskProblemMatchers"]?.Run(
			{ execution: { id: "t" } },

			TaskState,
		);

		await ReverseNotifications[
			"ExtHostTaskService$onDidEndTaskProblemMatchers"
		]?.Run([{ execution: { id: "t" }, hasErrors: true }], TaskState);

		const ToolState = CreateState("ExtHostLanguageModelTools", Calls);

		await ReverseRequests["ExtHostChatSkills$invokeTool"]?.Run(
			{ dto: { toolId: "tool" } },

			ToolState,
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

		await ReverseRequests["scm.provideHistoryItemChanges"]?.Run(
			{ handle: 7, historyItemID: "h1" },

			State,
		);

		await ReverseRequests["ExtHostSCM$provideHistoryItemRefs"]?.Run(
			{ handle: "7", historyItemRefs: ["r1"] },

			State,
		);

		await ReverseRequests[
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

		const MissingHandle = ReverseRequests["scm.resolveHistoryItem"]!;

		await expect(MissingHandle.Run({}, State)).rejects.toThrow(
			"Cocoon:Reverse:MissingHandle:scm.resolveHistoryItem",
		);

		const MissingItem = ReverseRequests["ExtHostSCM$resolveHistoryItem"]!;

		await expect(MissingItem.Run({ handle: 7 }, State)).rejects.toThrow(
			"Cocoon:Reverse:MissingHistoryItemID:scm.resolveHistoryItem",
		);

		const MissingPath =
			ReverseRequests[
				"ExtHostSCM$resolveHistoryItemChangeRangeChatContext"
			]!;

		await expect(
			MissingPath.Run({ handle: 7, historyItemID: "h1" }, State),
		).rejects.toThrow(
			"Cocoon:Reverse:MissingPath:scm.resolveHistoryItemChangeRangeChatContext",
		);
	});
});
