/**
 * # Cocoon/Test/Protocol/ChatAgentRoutes.test.ts: chat agent reverse routes forward to the ext-host proxy.
 *
 * @module Test/Protocol/ChatAgentRoutes
 *
 * ## Contract
 *
 * - `ReverseRequests` maps `ExtHostChatAgents2$invokeAgent`,
 *   `$provideFollowups`, `$provideChatTitle` and `$provideChatSummary` to the
 *   matching `ExtHostChatAgents2` proxy calls, appending the request-scoped
 *   `CancellationTokenStub` as the token argument.
 * - `ReverseNotifications` maps `ExtHostChatAgents2$setRequestTools` and
 *   `$setYieldRequested` to the matching proxy calls.
 * - Both object payloads (`{ handle, request, ... }`) and positional arrays
 *   are accepted; a missing/invalid handle is rejected before the proxy call.
 * - `MUST` fail if a route reorders arguments, drops the token, or forwards an
 *   invalid handle.
 *
 * ## Limits
 *
 * - Uses a recording proxy double; the real ext-host `ExtHostChatAgents2` and
 *   its cancellation transport are not executed here.
 */

import { describe, expect, it, vi } from "vitest";

import {
	ReverseNotifications,
	ReverseRequests,
} from "../../Source/Protocol/Reverse.js";

import CancellationTokenStub from "../../Source/Protocol/Reverse/Core/Value/CancellationTokenStub.js";

import Classify from "../../Source/Protocol/MainContext/Function/Classify.js";

import RelayMethod from "../../Source/Protocol/Relay/Function/Method/RelayMethod.js";

/** Builds one recording ext-host proxy state. */
const CreateState = () => {

	const Proxy: Record<string, any> = {
		$invokeAgent: vi.fn(async (...Args: any[]) => ({ Args })),

		$provideChatSummary: vi.fn(async (...Args: any[]) => "summary"),

		$provideChatTitle: vi.fn(async (...Args: any[]) => "title"),

		$provideFollowups: vi.fn(async (...Args: any[]) => [{ title: "Next" }]),

		$setRequestTools: vi.fn(async (...Args: any[]) => undefined),

		$setYieldRequested: vi.fn((...Args: any[]) => undefined),
	};

	return {
		Proxy,

		State: {
			ExtHostContext: { ExtHostChatAgents2: "ExtHostChatAgents2" },

			RPC: {
				getProxy: (Identifier: string) =>
					Identifier === "ExtHostChatAgents2" ? Proxy : undefined,
			},
		} as any,
	};
};

const Request = {

	agentId: "test.participant",

	message: "hello",

	requestId: "request-1",

	variables: { variables: [] },
};

const Context = { history: [] };

describe("chat agent reverse routes", () => {
	it("exposes the chat agent request and notification routes", () => {
		for (const Key of [
			"ExtHostChatAgents2$invokeAgent",

			"ExtHostChatAgents2$provideFollowups",

			"ExtHostChatAgents2$provideChatTitle",

			"ExtHostChatAgents2$provideChatSummary",
		]) {
			expect(ReverseRequests[Key], `${Key} request route`).toBeDefined();

			expect(ReverseRequests[Key].Kind, `${Key} kind`).toBe("Request");

			expect(ReverseRequests[Key].Shape, `${Key} shape`).toBe(
				"ExtHostChatAgents2",
			);
		}

		for (const Key of [
			"ExtHostChatAgents2$setRequestTools",

			"ExtHostChatAgents2$setYieldRequested",
		]) {
			expect(
				ReverseNotifications[Key],

				`${Key} notification route`,
			).toBeDefined();

			expect(ReverseNotifications[Key].Kind, `${Key} kind`).toBe(
				"Notification",
			);

			expect(ReverseNotifications[Key].Shape, `${Key} shape`).toBe(
				"ExtHostChatAgents2",
			);
		}
	});

	it("forwards invokeAgent with handle, request, context and the cancellation token", async () => {
		const { Proxy, State } = CreateState();

		const Reply = await ReverseRequests[
			"ExtHostChatAgents2$invokeAgent"
		].Run({ context: Context, handle: 3, request: Request }, State);

		expect(Reply).toEqual({
			Args: [3, Request, Context, CancellationTokenStub],
		});

		expect(Proxy.$invokeAgent).toHaveBeenCalledTimes(1);

		expect(Proxy.$invokeAgent.mock.calls[0][0]).toBe(3);

		expect(Proxy.$invokeAgent.mock.calls[0][1]).toBe(Request);

		expect(Proxy.$invokeAgent.mock.calls[0][2]).toBe(Context);

		expect(Proxy.$invokeAgent.mock.calls[0][3]).toBe(CancellationTokenStub);
	});

	it("accepts a numeric-string handle and a positional payload", async () => {
		const { Proxy, State } = CreateState();

		await ReverseRequests["ExtHostChatAgents2$invokeAgent"].Run(
			["7", Request, Context],

			State,
		);

		expect(Proxy.$invokeAgent.mock.calls[0][0]).toBe(7);

		expect(Proxy.$invokeAgent.mock.calls[0][1]).toBe(Request);

		expect(Proxy.$invokeAgent.mock.calls[0][2]).toBe(Context);
	});

	it("rejects a missing handle before calling the proxy", async () => {
		const { Proxy, State } = CreateState();

		await expect(
			ReverseRequests["ExtHostChatAgents2$invokeAgent"].Run(
				{ request: Request },

				State,
			),
		).rejects.toThrow();

		expect(Proxy.$invokeAgent).not.toHaveBeenCalled();
	});

	it("forwards provideFollowups, provideChatTitle and provideChatSummary with the ext-host argument order", async () => {
		const { Proxy, State } = CreateState();

		const Result = { metadata: { ok: true } };

		expect(
			await ReverseRequests["ExtHostChatAgents2$provideFollowups"].Run(
				{
					context: Context,
					handle: 3,
					request: Request,
					result: Result,
				},

				State,
			),
		).toEqual([{ title: "Next" }]);

		expect(Proxy.$provideFollowups.mock.calls[0]).toEqual([
			Request,

			3,

			Result,

			Context,

			CancellationTokenStub,
		]);

		const History = [{ request: Request, response: [], result: {} }];

		expect(
			await ReverseRequests["ExtHostChatAgents2$provideChatTitle"].Run(
				{ handle: 3, history: History },

				State,
			),
		).toBe("title");

		expect(Proxy.$provideChatTitle.mock.calls[0]).toEqual([
			3,

			History,

			CancellationTokenStub,
		]);

		expect(
			await ReverseRequests["ExtHostChatAgents2$provideChatSummary"].Run(
				{ handle: 3, history: History },

				State,
			),
		).toBe("summary");

		expect(Proxy.$provideChatSummary.mock.calls[0]).toEqual([
			3,

			History,

			CancellationTokenStub,
		]);
	});

	it("forwards setRequestTools and setYieldRequested notifications", async () => {
		const { Proxy, State } = CreateState();

		await ReverseNotifications["ExtHostChatAgents2$setRequestTools"].Run(
			{ requestId: "request-1", tools: { tool: true } },

			State,
		);

		expect(Proxy.$setRequestTools.mock.calls[0]).toEqual([
			"request-1",

			{ tool: true },
		]);

		await ReverseNotifications["ExtHostChatAgents2$setYieldRequested"].Run(
			{ requestId: "request-1", value: true },

			State,
		);

		expect(Proxy.$setYieldRequested.mock.calls[0]).toEqual([
			"request-1",

			true,
		]);
	});

	it("relays ExtHostChatAgents2 inherited progress callbacks to Mountain", () => {
		for (const Method of ["$handleProgressChunk", "$handleAnchorResolve"]) {
			const Row = Classify("MainThreadChatAgents2", Method);

			expect(Row.Kind, `${Method} kind`).toBe("Relay");

			expect(Row.Surface, `${Method} surface`).toBe(
				"ExtHostRPC/MainThreadChatAgentsShape2",
			);

			expect(RelayMethod(Row.Surface, Method), `${Method} wire`).toBe(
				Method.slice(1),
			);
		}

		expect(
			Classify("MainThreadChatAgents2", "$notAnAgentMethod").Kind,
		).toBe("Discard");
	});
});
