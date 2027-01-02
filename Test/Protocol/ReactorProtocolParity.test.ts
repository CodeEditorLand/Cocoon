/**
 * # Cocoon/Test/Protocol/ReactorProtocolParity.test.ts: reverse request/notification dispatch behavior.
 *
 * @module Test/Protocol/ReactorProtocolParity
 *
 * ## Contract
 *
 * - The pinned provider reverse-request wires (`ExtHostChatProvider$provideLanguageModelChatInfo`,
 *   `ExtHostChatProvider$isFileIgnored`, `ExtHostLanguageModelTools$invokeTool`,
 *   `ExtHostEmbeddings$provideEmbeddings`, `ExtHostAiEmbeddingVector$provideAiEmbeddingVector`,
 *   `ExtHostAiSettingsSearch$startSearch`), the nine `ExtHostAuthentication` requests and the six
 *   `ExtHostComments` requests are generated request rows dispatched through
 *   `ReverseRegistry.Requests` (never as notifications).
 * - The two authentication notifications and `ExtHostComments$deleteCommentThread` stay in
 *   `ReverseRegistry.Notifications` only (never requests).
 * - `ExtHostAiSettingsSearch$startSearch` (and its legacy bare alias `$startSearch`) dispatch
 *   through the hand `StartSearchRoute` to
 *   `ExtHostAiSettingsSearch.$startSearch(handle, query, option, token)`.
 * - `MUST` stay deterministic: generated TS routes and the reverse registry only; no server,
 *   RPC or extension host is started.
 *
 * ## Limits
 *
 * - Runtime dispatch tables and one proxy dispatch; cross-language parity with the Rust reactor
 *   protocol catalog / transport manifest is owned by the Maintain generators and their
 *   freshness validators, not by a test source scan.
 */

import { describe, expect, it } from "vitest";

import { ReverseRoutes } from "../../Source/Protocol/Generated/ReverseRoutes.js";
import {
	CancellationTokenStub,
	CreateReverse,
	ReverseNotifications,
	ReverseRegistry,
	ReverseRequests,
} from "../../Source/Protocol/Reverse.js";
import CreateGeneratedRoutes from "../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateGeneratedRoutes.js";

/** One generated reverse-route row, reduced to the audited fields. */
interface Row {
	readonly Key: string;

	readonly Kind: "Notification" | "Request";
}

const Rows = ReverseRoutes as readonly Row[];

const GeneratedNotifications = CreateGeneratedRoutes("Notification");

const GeneratedRequests = CreateGeneratedRoutes("Request");

const ProtocolRequestWires = [
	"ExtHostChatProvider$provideLanguageModelChatInfo",

	"ExtHostChatProvider$isFileIgnored",

	"ExtHostLanguageModelTools$invokeTool",

	"ExtHostEmbeddings$provideEmbeddings",

	"ExtHostAiEmbeddingVector$provideAiEmbeddingVector",

	"ExtHostAiSettingsSearch$startSearch",
];

const AuthenticationRequests = [
	"ExtHostAuthentication$getSession",

	"ExtHostAuthentication$getAccounts",

	"ExtHostAuthentication$getSessions",

	"ExtHostAuthentication$createSession",

	"ExtHostAuthentication$removeSession",

	"ExtHostAuthentication$getSessionsFromChallenges",

	"ExtHostAuthentication$createSessionFromChallenges",

	"ExtHostAuthentication$registerDynamicAuthProvider",

	"ExtHostAuthentication$registerXaaAuthProvider",
];

const AuthenticationNotifications = [
	"ExtHostAuthentication$onDidChangeDynamicAuthProviderTokens",

	"ExtHostAuthentication$onDidUnregisterAuthenticationProvider",
];

const CommentsRequests = [
	"ExtHostComments$provideCommentingRanges",

	"ExtHostComments$createCommentThreadTemplate",

	"ExtHostComments$updateCommentThreadTemplate",

	"ExtHostComments$updateCommentThread",

	"ExtHostComments$setActiveComment",

	"ExtHostComments$toggleReaction",
];

const CommentsNotifications = ["ExtHostComments$deleteCommentThread"];

describe("Cocoon reverse protocol dispatch", () => {
	it("dispatches the pinned provider reverse-request wires as requests", () => {
		for (const Wire of [
			...ProtocolRequestWires,
			...AuthenticationRequests,
			...CommentsRequests,
		]) {
			expect(
				Rows.find(
					(Each) => Each.Key === Wire && Each.Kind === "Request",
				),

				`${Wire} generated request row`,
			).toBeDefined();

			expect(
				ReverseRegistry.Requests[Wire],

				`${Wire} derived request handler`,
			).toBeDefined();

			expect(
				ReverseRegistry.Requests[Wire],

				`${Wire} derived request handler identity`,
			).toBe(ReverseRequests[Wire] ?? GeneratedRequests[Wire]);

			expect(
				ReverseRegistry.Notifications[Wire],

				`${Wire} must not be dispatchable as a notification`,
			).toBeUndefined();
		}
	});

	it("keeps protocol notifications out of the request table", () => {
		for (const Wire of [
			...AuthenticationNotifications,
			...CommentsNotifications,
		]) {
			expect(
				Rows.find(
					(Each) => Each.Key === Wire && Each.Kind === "Notification",
				),

				`${Wire} generated notification row`,
			).toBeDefined();

			expect(
				ReverseRegistry.Notifications[Wire],

				`${Wire} derived notification handler`,
			).toBe(ReverseNotifications[Wire] ?? GeneratedNotifications[Wire]);

			expect(
				ReverseRegistry.Requests[Wire],

				`${Wire} must not be dispatchable as a request`,
			).toBeUndefined();
		}
	});

	it("dispatches ExtHostAiSettingsSearch startSearch to the ext-host proxy", async () => {
		const Calls: Array<{
			Args: any[];

			Identifier: any;

			Method: string;
		}> = [];

		const Reverse = CreateReverse(
			{
				getProxy: (Identifier: any) =>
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
										Identifier,
										Method: Name,
									});

									return [{ score: 1, uri: "file:///a.ts" }];
								};
							},
						},
					),
			},

			{
				ExtHostAiSettingsSearch: { sid: "ExtHostAiSettingsSearch" },
			},
		);

		const Result = await Reverse.Request(
			"ExtHostAiSettingsSearch$startSearch",

			JSON.stringify([
				"handle-1",

				"needle",

				{ embeddingsOnly: true, limit: 3 },
			]),
		);

		expect(JSON.parse(Result)).toEqual([{ score: 1, uri: "file:///a.ts" }]);

		expect(Calls).toHaveLength(1);

		expect(Calls[0]!.Identifier).toEqual({
			sid: "ExtHostAiSettingsSearch",
		});

		expect(Calls[0]!.Method).toBe("$startSearch");

		expect(Calls[0]!.Args).toEqual([
			"handle-1",

			"needle",

			{ embeddingsOnly: true, limit: 3 },

			CancellationTokenStub,
		]);

		const Alias = await Reverse.Request(
			"$startSearch",

			JSON.stringify({ handle: "handle-2", query: "other" }),
		);

		expect(JSON.parse(Alias)).toEqual([{ score: 1, uri: "file:///a.ts" }]);

		expect(Calls).toHaveLength(2);

		expect(Calls[1]!.Method).toBe("$startSearch");

		expect(Calls[1]!.Args).toEqual([
			"handle-2",

			"other",

			{ embeddingsOnly: false, limit: 5 },

			CancellationTokenStub,
		]);
	});
});
