/**
 * # Cocoon/Source/Protocol/Reverse/Notebook/LanguageModel/Route/LanguageModelNotebookNotificationRoutes.ts: LanguageModelNotebookNotificationRoutes.
 *
 * @module Protocol/Reverse/Notebook/LanguageModel/Route/LanguageModelNotebookNotificationRoutes
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import ProviderArgumentOf from "../../../Provider/Function/ProviderArgumentOf.js";

import ProviderArrayOf from "../../../Provider/Function/ProviderArrayOf.js";

import NormalizeNotebookDelta from "../../Function/NormalizeNotebookDelta.js";

import ReviveChatTree from "../../Function/ReviveChatTree.js";

import WrapSerializable from "../../Serialization/Function/WrapSerializable.js";

/** LM binary-buffer and notebook delta notification routes. */

const LanguageModelNotebookNotificationRoutes: Record<string, ReverseRoute> = {

	$acceptDocumentAndEditorsDelta: {
		Kind: "Notification",

		Proxy: "$acceptDocumentAndEditorsDelta",

		Run: async (Payload: any, State: ReverseState) => {
			const Wrapped = await WrapSerializable(
				await NormalizeNotebookDelta(Payload?.value ?? Payload),
			);

			await ProxyOf(
				State,

				"ExtHostNotebook",
			).$acceptDocumentAndEditorsDelta(Wrapped);

			return undefined;
		},

		Shape: "ExtHostNotebook",
	},

	ExtHostChatProvider$acceptResponsePart: {
		Kind: "Notification",

		Proxy: "$acceptResponsePart",

		Run: async (Payload: any, State: ReverseState) => {
			const RequestID = ProviderArgumentOf(Payload, 0, "requestId") ?? 0;

			const ChunkRaw = ProviderArgumentOf(Payload, 1, "chunk");

			const Chunk = await WrapSerializable(
				await ReviveChatTree(
					ChunkRaw &&
						typeof ChunkRaw === "object" &&
						"value" in ChunkRaw
						? ChunkRaw.value
						: ProviderArrayOf(ChunkRaw),
				),
			);

			await ProxyOf(State, "ExtHostChatProvider").$acceptResponsePart(
				RequestID,

				Chunk,
			);

			return undefined;
		},

		Shape: "ExtHostChatProvider",
	},

	ExtHostNotebook$acceptDocumentAndEditorsDelta: {
		Kind: "Notification",

		Proxy: "$acceptDocumentAndEditorsDelta",

		Run: async (Payload: any, State: ReverseState) => {
			const Wrapped = await WrapSerializable(
				await NormalizeNotebookDelta(Payload?.value ?? Payload),
			);

			await ProxyOf(
				State,

				"ExtHostNotebook",
			).$acceptDocumentAndEditorsDelta(Wrapped);

			return undefined;
		},

		Shape: "ExtHostNotebook",
	},

	ExtHostNotebook$releaseNotebookCellStatusBarItems: {
		Kind: "Notification",

		Proxy: "$releaseNotebookCellStatusBarItems",

		Run: async (Payload: any, State: ReverseState) => {
			const CacheID =
				ProviderArgumentOf(Payload, 0, "cacheId") ??
				Payload?.cacheId ??
				"";

			ProxyOf(
				State,

				"ExtHostNotebook",
			).$releaseNotebookCellStatusBarItems(CacheID);

			return undefined;
		},

		Shape: "ExtHostNotebook",
	},
};

LanguageModelNotebookNotificationRoutes[
	"notebook.releaseNotebookCellStatusBarItems"
] =
	LanguageModelNotebookNotificationRoutes[
		"ExtHostNotebook$releaseNotebookCellStatusBarItems"
	]!;

export default LanguageModelNotebookNotificationRoutes;
