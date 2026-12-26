/**
 * # Cocoon/Source/Protocol/Reverse/Notebook/LanguageModel/Route/LanguageModelNotebookRequestRoutes.ts: LanguageModelNotebookRequestRoutes.
 *
 * @module Protocol/Reverse/Notebook/LanguageModel/Route/LanguageModelNotebookRequestRoutes
 */

import { NormalizeURI } from "../../../../InitData.js";

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import CancellationTokenStub from "../../../Core/Value/CancellationTokenStub.js";

import BytesOf from "../../../FileSystem/Buffer/Function/BytesOf.js";

import WrapVSBuffer from "../../../FileSystem/Buffer/Function/WrapVSBuffer.js";

import ProviderArgumentOf from "../../../Provider/Function/ProviderArgumentOf.js";

import ProviderArrayOf from "../../../Provider/Function/ProviderArrayOf.js";

import ProviderHandleOf from "../../../Provider/Function/ProviderHandleOf.js";

import JSONSafe from "../../Function/JSONSafe.js";

import NormalizeNotebookData from "../../Function/NormalizeNotebookData.js";

import ReviveChatTree from "../../Function/ReviveChatTree.js";

import WrapSerializable from "../../Serialization/Function/WrapSerializable.js";

/** LM binary-buffer and notebook serializer request routes. */

const LanguageModelNotebookRequestRoutes: Record<string, ReverseRoute> = {

	ExtHostChatProvider$startChatRequest: {
		Kind: "Request",

		Proxy: "$startChatRequest",

		Run: async (Payload: any, State: ReverseState) => {
			const ModelID = ProviderArgumentOf(Payload, 0, "modelId") ?? "";

			const RequestID = ProviderArgumentOf(Payload, 1, "requestId") ?? 0;

			const From = ProviderArgumentOf(Payload, 2, "from");

			const MessagesRaw = ProviderArgumentOf(Payload, 3, "messages");

			const Messages = await WrapSerializable(
				await ReviveChatTree(
					MessagesRaw &&
						typeof MessagesRaw === "object" &&
						"value" in MessagesRaw
						? MessagesRaw.value
						: ProviderArrayOf(MessagesRaw),
				),
			);

			const Options = ProviderArgumentOf(Payload, 4, "options") ?? {};

			await ProxyOf(State, "ExtHostChatProvider").$startChatRequest(
				ModelID,

				RequestID,

				From,

				Messages,

				Options,

				CancellationTokenStub,
			);

			return undefined;
		},

		Shape: "ExtHostChatProvider",
	},

	ExtHostNotebook$dataToNotebook: {
		Kind: "Request",

		Proxy: "$dataToNotebook",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = ProviderHandleOf(
				ProviderArgumentOf(Payload, 0, "handle"),

				"ExtHostNotebook$dataToNotebook",
			);

			const Buffer = await WrapVSBuffer(
				BytesOf(
					ProviderArgumentOf(Payload, 1, "bytes") ??
						ProviderArgumentOf(Payload, 1, "data"),
				) ?? new Uint8Array(0),
			);

			const Answer = await ProxyOf(
				State,

				"ExtHostNotebook",
			).$dataToNotebook(
				Handle,

				Buffer,

				CancellationTokenStub,
			);

			return JSONSafe(
				Answer &&
					typeof Answer === "object" &&
					"value" in Answer &&
					!Array.isArray(Answer.cells)
					? Answer.value
					: Answer,
			);
		},

		Shape: "ExtHostNotebook",
	},

	ExtHostNotebook$notebookToData: {
		Kind: "Request",

		Proxy: "$notebookToData",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = ProviderHandleOf(
				ProviderArgumentOf(Payload, 0, "handle"),

				"ExtHostNotebook$notebookToData",
			);

			const Wrapped = await WrapSerializable(
				await NormalizeNotebookData(
					ProviderArgumentOf(Payload, 1, "data") ??
						ProviderArgumentOf(Payload, 1, "notebookData"),
				),
			);

			return JSONSafe(
				await ProxyOf(State, "ExtHostNotebook").$notebookToData(
					Handle,

					Wrapped,

					CancellationTokenStub,
				),
			);
		},

		Shape: "ExtHostNotebook",
	},

	ExtHostNotebook$provideNotebookCellStatusBarItems: {
		Kind: "Request",

		Proxy: "$provideNotebookCellStatusBarItems",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = ProviderHandleOf(
				ProviderArgumentOf(Payload, 0, "handle"),

				"ExtHostNotebook$provideNotebookCellStatusBarItems",
			);

			const UriRaw = ProviderArgumentOf(Payload, 1, "uri");

			const Index = ProviderArgumentOf(Payload, 2, "index") ?? 0;

			return ProxyOf(
				State,

				"ExtHostNotebook",
			).$provideNotebookCellStatusBarItems(
				Handle,

				NormalizeURI(UriRaw),

				Index,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostNotebook",
	},
};

// Sky/legacy aliases for the notebook serializer and status-bar routes.

LanguageModelNotebookRequestRoutes["notebook.dataToNotebook"] =
	LanguageModelNotebookRequestRoutes["ExtHostNotebook$dataToNotebook"]!;

LanguageModelNotebookRequestRoutes["notebook.notebookToData"] =
	LanguageModelNotebookRequestRoutes["ExtHostNotebook$notebookToData"]!;

LanguageModelNotebookRequestRoutes[
	"notebook.provideNotebookCellStatusBarItems"
] =
	LanguageModelNotebookRequestRoutes[
		"ExtHostNotebook$provideNotebookCellStatusBarItems"
	]!;

export default LanguageModelNotebookRequestRoutes;
