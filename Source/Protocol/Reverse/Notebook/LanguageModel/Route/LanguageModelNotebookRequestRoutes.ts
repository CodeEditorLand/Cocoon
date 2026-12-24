/**
 * # Cocoon/Source/Protocol/Reverse/Notebook/LanguageModel/Route/LanguageModelNotebookRequestRoutes.ts: LanguageModelNotebookRequestRoutes.
 *
 * @module Protocol/Reverse/Notebook/LanguageModel/Route/LanguageModelNotebookRequestRoutes
 */

import { NormalizeUri } from "../../../../InitData.js";

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import CancellationTokenStub from "../../../Core/Value/CancellationTokenStub.js";

import BytesOf from "../../../FileSystem/Buffer/Function/BytesOf.js";

import WrapVSBuffer from "../../../FileSystem/Buffer/Function/WrapVSBuffer.js";

import ProviderArgumentOf from "../../../Provider/Function/ProviderArgumentOf.js";

import ProviderArrayOf from "../../../Provider/Function/ProviderArrayOf.js";

import ProviderHandleOf from "../../../Provider/Function/ProviderHandleOf.js";

import JsonSafe from "../../Function/JsonSafe.js";

import NormalizeNotebookData from "../../Function/NormalizeNotebookData.js";

import ReviveChatTree from "../../Function/ReviveChatTree.js";

import WrapSerializable from "../../Serialization/Function/WrapSerializable.js";

/** LM binary-buffer and notebook serializer request routes. */

const LanguageModelNotebookRequestRoutes: Record<string, ReverseRoute> = {
	ExtHostChatProvider$startChatRequest: {
		Kind: "Request",

		Proxy: "$startChatRequest",

		Run: async (Payload: any, State: ReverseState) => {
			const ModelId = ProviderArgumentOf(Payload, 0, "modelId") ?? "";

			const RequestId = ProviderArgumentOf(Payload, 1, "requestId") ?? 0;

			const From = ProviderArgumentOf(Payload, 2, "from");

			const MessagesRaw = ProviderArgumentOf(Payload, 3, "messages");

			const RawValue =
				MessagesRaw &&
				typeof MessagesRaw === "object" &&
				"value" in MessagesRaw
					? MessagesRaw.value
					: ProviderArrayOf(MessagesRaw);

			const Revived = await ReviveChatTree(RawValue);

			const Messages = await WrapSerializable(Revived);

			const Options = ProviderArgumentOf(Payload, 4, "options") ?? {};

			const ChatProvider = ProxyOf(State, "ExtHostChatProvider");

			await ChatProvider.$startChatRequest(
				ModelId,

				RequestId,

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

			const RawBytes =
				ProviderArgumentOf(Payload, 1, "bytes") ??
				ProviderArgumentOf(Payload, 1, "data");

			const Bytes = BytesOf(RawBytes) ?? new Uint8Array(0);

			const Buffer = await WrapVSBuffer(Bytes);

			const Notebook = ProxyOf(State, "ExtHostNotebook");

			const Answer = await Notebook.$dataToNotebook(
				Handle,

				Buffer,

				CancellationTokenStub,
			);

			const Reply =
				Answer &&
				typeof Answer === "object" &&
				"value" in Answer &&
				!Array.isArray(Answer.cells)
					? Answer.value
					: Answer;

			return JsonSafe(Reply);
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

			const RawData =
				ProviderArgumentOf(Payload, 1, "data") ??
				ProviderArgumentOf(Payload, 1, "notebookData");

			const Normalized = await NormalizeNotebookData(RawData);

			const Wrapped = await WrapSerializable(Normalized);

			const Notebook = ProxyOf(State, "ExtHostNotebook");

			const Answer = await Notebook.$notebookToData(
				Handle,

				Wrapped,

				CancellationTokenStub,
			);

			return JsonSafe(Answer);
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

			const Notebook = ProxyOf(State, "ExtHostNotebook");

			return Notebook.$provideNotebookCellStatusBarItems(
				Handle,

				NormalizeUri(UriRaw),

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
