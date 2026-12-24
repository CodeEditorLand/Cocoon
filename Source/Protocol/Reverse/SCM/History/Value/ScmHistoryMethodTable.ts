/**
 * # Cocoon/Source/Protocol/Reverse/SCM/History/Value/ScmHistoryMethodTable.ts: ScmHistoryMethodTable.
 *
 * @module Protocol/Reverse/SCM/History/Value/ScmHistoryMethodTable
 */

import { GrpcError, GrpcStatus } from "../../../../Server.js";

import ScmHandleOf from "../../../Core/Identity/Function/ScmHandleOf.js";

import CancellationTokenStub from "../../../Core/Value/CancellationTokenStub.js";

import ScmHistoryItemIdOf from "../Function/ScmHistoryItemIdOf.js";

import ScmHistoryParentIdOf from "../Function/ScmHistoryParentIdOf.js";

import ScmHistoryRefsOf from "../Function/ScmHistoryRefsOf.js";

const ScmHistoryMethodTable: ReadonlyArray<{
	Wire: string;

	Proxy: string;

	Build: (Payload: any, Method: string) => any[];
}> = [
	{
		Build: (Payload, Method) => [
			ScmHandleOf(Payload, Method),

			ScmHistoryItemIdOf(Payload, Method, "historyItemId"),

			ScmHistoryParentIdOf(Payload),

			CancellationTokenStub,
		],

		Proxy: "$provideHistoryItemChanges",

		Wire: "scm.provideHistoryItemChanges",
	},

	{
		Build: (Payload, Method) => [
			ScmHandleOf(Payload, Method),

			ScmHistoryRefsOf(Payload),

			CancellationTokenStub,
		],

		Proxy: "$provideHistoryItemRefs",

		Wire: "scm.provideHistoryItemRefs",
	},

	{
		Build: (Payload, Method) => [
			ScmHandleOf(Payload, Method),

			ScmHistoryItemIdOf(Payload, Method, "historyItemId"),

			CancellationTokenStub,
		],

		Proxy: "$resolveHistoryItem",

		Wire: "scm.resolveHistoryItem",
	},

	{
		Build: (Payload, Method) => [
			ScmHandleOf(Payload, Method),

			ScmHistoryItemIdOf(Payload, Method, "historyItemId"),

			CancellationTokenStub,
		],

		Proxy: "$resolveHistoryItemChatContext",

		Wire: "scm.resolveHistoryItemChatContext",
	},

	{
		Build: (Payload, Method) => {
			const Path = typeof Payload?.path === "string" ? Payload.path : "";

			if (Path.length === 0) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					`Cocoon:Reverse:MissingPath:${Method}`,
				);
			}

			return [
				ScmHandleOf(Payload, Method),

				ScmHistoryItemIdOf(Payload, Method, "historyItemId"),

				ScmHistoryParentIdOf(Payload),

				Path,

				CancellationTokenStub,
			];
		},

		Proxy: "$resolveHistoryItemChangeRangeChatContext",

		Wire: "scm.resolveHistoryItemChangeRangeChatContext",
	},

	{
		Build: (Payload, Method) => [
			ScmHandleOf(Payload, Method),

			ScmHistoryRefsOf(Payload),

			CancellationTokenStub,
		],

		Proxy: "$resolveHistoryItemRefsCommonAncestor",

		Wire: "scm.resolveHistoryItemRefsCommonAncestor",
	},
];

export default ScmHistoryMethodTable;
