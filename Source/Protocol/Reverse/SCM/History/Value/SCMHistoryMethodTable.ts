/**
 * # Cocoon/Source/Protocol/Reverse/SCM/History/Value/SCMHistoryMethodTable.ts: SCMHistoryMethodTable.
 *
 * @module Protocol/Reverse/SCM/History/Value/SCMHistoryMethodTable
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

import SCMHandleOf from "../../../Core/Identity/Function/SCMHandleOf.js";

import CancellationTokenStub from "../../../Core/Value/CancellationTokenStub.js";

import SCMHistoryItemIDOf from "../Function/SCMHistoryItemIDOf.js";

import SCMHistoryParentIDOf from "../Function/SCMHistoryParentIDOf.js";

import SCMHistoryRefsOf from "../Function/SCMHistoryRefsOf.js";

const SCMHistoryMethodTable: ReadonlyArray<{

	Wire: string;

	Proxy: string;

	Build: (Payload: any, Method: string) => any[];
}> = [
	{

		Build: (Payload, Method) => [
			SCMHandleOf(Payload, Method),

			SCMHistoryItemIDOf(Payload, Method, "historyItemId"),

			SCMHistoryParentIDOf(Payload),

			CancellationTokenStub,
		],

		Proxy: "$provideHistoryItemChanges",

		Wire: "scm.provideHistoryItemChanges",
	},

	{

		Build: (Payload, Method) => [
			SCMHandleOf(Payload, Method),

			SCMHistoryRefsOf(Payload),

			CancellationTokenStub,
		],

		Proxy: "$provideHistoryItemRefs",

		Wire: "scm.provideHistoryItemRefs",
	},

	{

		Build: (Payload, Method) => [
			SCMHandleOf(Payload, Method),

			SCMHistoryItemIDOf(Payload, Method, "historyItemId"),

			CancellationTokenStub,
		],

		Proxy: "$resolveHistoryItem",

		Wire: "scm.resolveHistoryItem",
	},

	{

		Build: (Payload, Method) => [
			SCMHandleOf(Payload, Method),

			SCMHistoryItemIDOf(Payload, Method, "historyItemId"),

			CancellationTokenStub,
		],

		Proxy: "$resolveHistoryItemChatContext",

		Wire: "scm.resolveHistoryItemChatContext",
	},

	{

		Build: (Payload, Method) => {
			const Path = typeof Payload?.path === "string" ? Payload.path : "";

			if (Path.length === 0) {
				throw new gRPCError(
					gRPCStatus.InvalidArgument,

					`Cocoon:Reverse:MissingPath:${Method}`,
				);
			}

			return [
				SCMHandleOf(Payload, Method),

				SCMHistoryItemIDOf(Payload, Method, "historyItemId"),

				SCMHistoryParentIDOf(Payload),

				Path,

				CancellationTokenStub,
			];
		},

		Proxy: "$resolveHistoryItemChangeRangeChatContext",

		Wire: "scm.resolveHistoryItemChangeRangeChatContext",
	},

	{

		Build: (Payload, Method) => [
			SCMHandleOf(Payload, Method),

			SCMHistoryRefsOf(Payload),

			CancellationTokenStub,
		],

		Proxy: "$resolveHistoryItemRefsCommonAncestor",

		Wire: "scm.resolveHistoryItemRefsCommonAncestor",
	},
];

export default SCMHistoryMethodTable;
