/**
 * # Cocoon/Source/Protocol/Reverse/Language/SemanticToken/Route/SemanticTokenRoutes.ts: SemanticTokenRoutes.
 *
 * @module Protocol/Reverse/Language/SemanticToken/Route/SemanticTokenRoutes
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import CancellationTokenStub from "../../../Core/Value/CancellationTokenStub.js";

import LanguageArgumentsOf from "../../Function/LanguageArgumentsOf.js";

import LanguagePair from "../../Function/LanguagePair.js";

import DecodeSemanticTokens from "../Function/DecodeSemanticTokens.js";

import SemanticTokenPreviousResultOf from "../Function/SemanticTokenPreviousResultOf.js";

/** Semantic-token reverse routes with the corrected previousResultId coercion. */

const SemanticTokenRoutes: Record<string, ReverseRoute> = {
	$provideDocumentRangeSemanticTokens: {
		Kind: "Request",

		Proxy: "$provideDocumentRangeSemanticTokens",

		Run: async (Payload: any, State: ReverseState) => {
			const Args = LanguageArgumentsOf(
				Payload,

				"$provideDocumentRangeSemanticTokens",
			);

			const [Handle, Resource] = LanguagePair(
				Args,

				"$provideDocumentRangeSemanticTokens",
			);

			const Target = ProxyOf(State, "ExtHostLanguageFeatures");

			const Result = await Target.$provideDocumentRangeSemanticTokens(
				Handle,

				Resource,

				Args[2],

				CancellationTokenStub,
			);

			return DecodeSemanticTokens(Result);
		},

		Shape: "ExtHostLanguageFeatures",
	},

	$provideDocumentSemanticTokens: {
		Kind: "Request",

		Proxy: "$provideDocumentSemanticTokens",

		Run: async (Payload: any, State: ReverseState) => {
			const Args = LanguageArgumentsOf(
				Payload,

				"$provideDocumentSemanticTokens",
			);

			const [Handle, Resource] = LanguagePair(
				Args,

				"$provideDocumentSemanticTokens",
			);

			const Target = ProxyOf(State, "ExtHostLanguageFeatures");

			const Result = await Target.$provideDocumentSemanticTokens(
				Handle,

				Resource,

				SemanticTokenPreviousResultOf(Args[2]),

				CancellationTokenStub,
			);

			return DecodeSemanticTokens(Result);
		},

		Shape: "ExtHostLanguageFeatures",
	},
};

export default SemanticTokenRoutes;
