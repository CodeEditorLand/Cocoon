/**
 * # Cocoon/Source/Protocol/Reverse/Provider/Route/ProviderRequestRoutes.ts: ProviderRequestRoutes.
 *
 * @module Protocol/Reverse/Provider/Route/ProviderRequestRoutes
 */

import { NormalizeURI } from "../../../InitData.js";

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

import CancellationTokenStub from "../../Core/Value/CancellationTokenStub.js";

import CoverageDetailsRoute from "../Function/CoverageDetailsRoute.js";

import ProvidePromptFilesRoute from "../Function/ProvidePromptFilesRoute.js";

import ProviderArgumentOf from "../Function/ProviderArgumentOf.js";

import ProviderArrayOf from "../Function/ProviderArrayOf.js";

import ProviderHandleOf from "../Function/ProviderHandleOf.js";

/** Reverse requests for chat, language-model, testing and notebook pulls. */

const ProviderRequestRoutes: Record<string, ReverseRoute> = {

	ExtHostAiEmbeddingVector$provideAiEmbeddingVector: {
		Kind: "Request",

		Proxy: "$provideAiEmbeddingVector",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = ProviderHandleOf(
				ProviderArgumentOf(Payload, 0, "handle"),

				"ExtHostAiEmbeddingVector$provideAiEmbeddingVector",
			);

			const Strings = ProviderArrayOf(
				ProviderArgumentOf(Payload, 1, "strings"),
			);

			return ProxyOf(
				State,

				"ExtHostAiEmbeddingVector",
			).$provideAiEmbeddingVector(
				Handle,

				Strings,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostAiEmbeddingVector",
	},

	ExtHostAiRelatedInformation$provideAiRelatedInformation: {
		Kind: "Request",

		Proxy: "$provideAiRelatedInformation",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = ProviderHandleOf(
				ProviderArgumentOf(Payload, 0, "handle"),

				"ExtHostAiRelatedInformation$provideAiRelatedInformation",
			);

			const Query = ProviderArgumentOf(Payload, 1, "query") ?? {};

			return ProxyOf(
				State,

				"ExtHostAiRelatedInformation",
			).$provideAiRelatedInformation(
				Handle,

				Query,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostAiRelatedInformation",
	},

	ExtHostChatAgents2$providePromptFiles: ProvidePromptFilesRoute(),

	ExtHostChatProvider$isFileIgnored: {
		Kind: "Request",

		Proxy: "$isFileIgnored",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = ProviderHandleOf(
				ProviderArgumentOf(Payload, 0, "handle"),

				"ExtHostChatProvider$isFileIgnored",
			);

			const UriRaw = ProviderArgumentOf(Payload, 1, "uri");

			return ProxyOf(State, "ExtHostChatProvider").$isFileIgnored(
				Handle,

				UriRaw === undefined ? undefined : NormalizeURI(UriRaw),

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostChatProvider",
	},

	ExtHostChatProvider$provideLanguageModelChatInfo: {
		Kind: "Request",

		Proxy: "$provideLanguageModelChatInfo",

		Run: async (Payload: any, State: ReverseState) => {
			const Vendor = ProviderArgumentOf(Payload, 0, "vendor") ?? "";

			const Options = ProviderArgumentOf(Payload, 1, "options") ?? {};

			return ProxyOf(
				State,

				"ExtHostChatProvider",
			).$provideLanguageModelChatInfo(
				Vendor,

				Options,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostChatProvider",
	},

	ExtHostChatProvider$providePromptFiles: ProvidePromptFilesRoute(),

	ExtHostChatProvider$provideTokenLength: {
		Kind: "Request",

		Proxy: "$provideTokenLength",

		Run: async (Payload: any, State: ReverseState) => {
			const ModelID = ProviderArgumentOf(Payload, 0, "modelId") ?? "";

			const Value = ProviderArgumentOf(Payload, 1, "value") ?? "";

			return ProxyOf(State, "ExtHostChatProvider").$provideTokenLength(
				ModelID,

				Value,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostChatProvider",
	},

	ExtHostChatProvider$startChatRequest: {
		Kind: "Request",

		Proxy: "$startChatRequest",

		Run: async (Payload: any, State: ReverseState) => {
			const ModelID = ProviderArgumentOf(Payload, 0, "modelId") ?? "";

			const RequestID = ProviderArgumentOf(Payload, 1, "requestId") ?? 0;

			const From = ProviderArgumentOf(Payload, 2, "from");

			const MessagesRaw = ProviderArgumentOf(Payload, 3, "messages");

			const Messages =
				MessagesRaw &&
				typeof MessagesRaw === "object" &&
				"value" in MessagesRaw
					? MessagesRaw
					: { value: ProviderArrayOf(MessagesRaw) };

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

	ExtHostChatSkills$invokeTool: {
		Kind: "Request",

		Proxy: "$invokeTool",

		Run: async (Payload: any, State: ReverseState) => {
			const Dto = Array.isArray(Payload)

				? Payload[0]
				: (Payload?.dto ?? Payload);

			return ProxyOf(State, "ExtHostLanguageModelTools").$invokeTool(
				Dto,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostLanguageModelTools",
	},

	ExtHostEmbeddings$provideEmbeddings: {
		Kind: "Request",

		Proxy: "$provideEmbeddings",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = ProviderHandleOf(
				ProviderArgumentOf(Payload, 0, "handle"),

				"ExtHostEmbeddings$provideEmbeddings",
			);

			const Raw = ProviderArgumentOf(Payload, 1, "input");

			const Input =
				Raw === undefined ? [] : Array.isArray(Raw) ? Raw : [Raw];

			return ProxyOf(State, "ExtHostEmbeddings").$provideEmbeddings(
				Handle,

				Input,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostEmbeddings",
	},

	ExtHostLanguageModelTools$countTokensForInvocation: {
		Kind: "Request",

		Proxy: "$countTokensForInvocation",

		Run: async (Payload: any, State: ReverseState) => {
			const CallID = ProviderArgumentOf(Payload, 0, "callId") ?? "";

			const Input = ProviderArgumentOf(Payload, 1, "input") ?? "";

			return ProxyOf(
				State,

				"ExtHostLanguageModelTools",
			).$countTokensForInvocation(
				CallID,

				Input,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostLanguageModelTools",
	},

	ExtHostLanguageModelTools$handleToolStream: {
		Kind: "Request",

		Proxy: "$handleToolStream",

		Run: async (Payload: any, State: ReverseState) => {
			const ToolID = ProviderArgumentOf(Payload, 0, "toolId") ?? "";

			const Context = ProviderArgumentOf(Payload, 1, "context") ?? {};

			return ProxyOf(
				State,

				"ExtHostLanguageModelTools",
			).$handleToolStream(
				ToolID,

				Context,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostLanguageModelTools",
	},

	ExtHostLanguageModelTools$invokeTool: {
		Kind: "Request",

		Proxy: "$invokeTool",

		Run: async (Payload: any, State: ReverseState) => {
			const Dto = Array.isArray(Payload)

				? Payload[0]
				: (Payload?.dto ?? Payload);

			return ProxyOf(State, "ExtHostLanguageModelTools").$invokeTool(
				Dto,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostLanguageModelTools",
	},

	ExtHostLanguageModelTools$prepareToolInvocation: {
		Kind: "Request",

		Proxy: "$prepareToolInvocation",

		Run: async (Payload: any, State: ReverseState) => {
			const ToolID = ProviderArgumentOf(Payload, 0, "toolId") ?? "";

			const Context = ProviderArgumentOf(Payload, 1, "context") ?? {};

			return ProxyOf(
				State,

				"ExtHostLanguageModelTools",
			).$prepareToolInvocation(
				ToolID,

				Context,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostLanguageModelTools",
	},

	ExtHostTesting$getCoverageDetails: CoverageDetailsRoute(),

	"test.getCoverageDetails": CoverageDetailsRoute(),
};

export default ProviderRequestRoutes;
