/**
 * # Cocoon/Source/Protocol/Reverse/Language/Route/LanguageFeatureRoutes.ts: LanguageFeatureRoutes.
 *
 * @module Protocol/Reverse/Language/Route/LanguageFeatureRoutes
 */

import { NormalizeUri } from "../../../InitData.js";

import type LanguageFeatureRoute from "../../Contract/Interface/LanguageFeatureRoute.js";

import HandleOf from "../../Core/Identity/Function/HandleOf.js";

import UriOf from "../../Core/Identity/Function/UriOf.js";

import CancellationTokenStub from "../../Core/Value/CancellationTokenStub.js";

import DecorationResourcesOf from "../Function/DecorationResourcesOf.js";

import DecorationResultOf from "../Function/DecorationResultOf.js";

import HierarchyArgsOf from "../Function/HierarchyArgsOf.js";

import LanguageContextOf from "../Function/LanguageContextOf.js";

import LanguagePair from "../Function/LanguagePair.js";

import LanguagePositionOf from "../Function/LanguagePositionOf.js";

import DecodeSemanticTokens from "../SemanticToken/Function/DecodeSemanticTokens.js";

import SemanticTokensPreviousResultOf from "../SemanticToken/Function/SemanticTokensPreviousResultOf.js";

/**
 * Language-feature reverse table keyed by the Mountain method name. Every
 * builder receives Mountain's `[handle, ...]` array and returns the exact
 * `ExtHostLanguageFeatures` argument list, including the trailing
 * `CancellationTokenStub`.
 */

const LanguageFeatureRoutes: Readonly<Record<string, LanguageFeatureRoute>> = {
	$prepareCallHierarchy: {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				LanguagePositionOf(Args[2]),

				CancellationTokenStub,
			];
		},

		Proxy: "$prepareCallHierarchy",
	},

	$prepareCallHierarchyItems: {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				LanguagePositionOf(Args[2]),

				CancellationTokenStub,
			];
		},

		Proxy: "$prepareCallHierarchy",
	},

	$prepareDocumentPaste: {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				Array.isArray(Args[2]) ? Args[2] : [],

				Args[3] ?? { items: [] },

				CancellationTokenStub,
			];
		},

		Proxy: "$prepareDocumentPaste",
	},

	$prepareTypeHierarchy: {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				LanguagePositionOf(Args[2]),

				CancellationTokenStub,
			];
		},

		Proxy: "$prepareTypeHierarchy",
	},

	$prepareTypeHierarchyItems: {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				LanguagePositionOf(Args[2]),

				CancellationTokenStub,
			];
		},

		Proxy: "$prepareTypeHierarchy",
	},

	$provideCallHierarchyIncomingCalls: {
		Build: (Args: any[], Method: string) => [
			...HierarchyArgsOf(Args, Method),

			CancellationTokenStub,
		],

		Proxy: "$provideCallHierarchyIncomingCalls",
	},

	$provideCallHierarchyOutgoingCalls: {
		Build: (Args: any[], Method: string) => [
			...HierarchyArgsOf(Args, Method),

			CancellationTokenStub,
		],

		Proxy: "$provideCallHierarchyOutgoingCalls",
	},

	$provideCodeActions: {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				Args[2],

				LanguageContextOf(Args[3]),

				CancellationTokenStub,
			];
		},

		Proxy: "$provideCodeActions",
	},

	$provideCodeLenses: {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [Handle, Resource, CancellationTokenStub];
		},

		Proxy: "$provideCodeLenses",
	},

	$provideColorPresentations: {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				LanguageContextOf(Args[2]),

				CancellationTokenStub,
			];
		},

		Proxy: "$provideColorPresentations",
	},

	$provideCompletionItems: {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				LanguagePositionOf(Args[2]),

				LanguageContextOf(Args[3]),

				CancellationTokenStub,
			];
		},

		Proxy: "$provideCompletionItems",
	},

	$provideDeclaration: {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				LanguagePositionOf(Args[2]),

				CancellationTokenStub,
			];
		},

		Proxy: "$provideDeclaration",
	},

	$provideDefinition: {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				LanguagePositionOf(Args[2]),

				CancellationTokenStub,
			];
		},

		Proxy: "$provideDefinition",
	},

	$provideDocumentColors: {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [Handle, Resource, CancellationTokenStub];
		},

		Proxy: "$provideDocumentColors",
	},

	$provideDocumentFormattingEdits: {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				LanguageContextOf(Args[2]),

				CancellationTokenStub,
			];
		},

		Proxy: "$provideDocumentFormattingEdits",
	},

	$provideDocumentHighlights: {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				LanguagePositionOf(Args[2]),

				CancellationTokenStub,
			];
		},

		Proxy: "$provideDocumentHighlights",
	},

	$provideDocumentLinks: {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [Handle, Resource, CancellationTokenStub];
		},

		Proxy: "$provideDocumentLinks",
	},

	$provideDocumentOnDropEdits: {
		Build: (Args: any[], Method: string) => {
			const Handle = HandleOf({ handle: Args[0] }, Method);

			if (typeof Args[1] === "number") {
				return [
					Handle,

					Args[1],

					UriOf({ uri: Args[2] }, Method),

					LanguagePositionOf(Args[3]),

					Args[4] ?? { items: [] },

					CancellationTokenStub,
				];
			}

			return [
				Handle,

				0,

				UriOf({ uri: Args[1] }, Method),

				LanguagePositionOf(Args[2]),

				Args[3] ?? { items: [] },

				CancellationTokenStub,
			];
		},

		Proxy: "$provideDocumentOnDropEdits",
	},

	$provideDocumentRangeFormattingEdits: {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				Args[2],

				LanguageContextOf(Args[3]),

				CancellationTokenStub,
			];
		},

		Proxy: "$provideDocumentRangeFormattingEdits",
	},

	$provideDocumentRangeSemanticTokens: {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [Handle, Resource, Args[2], CancellationTokenStub];
		},

		Finish: DecodeSemanticTokens,

		Proxy: "$provideDocumentRangeSemanticTokens",
	},

	$provideDocumentRangesFormattingEdits: {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				Array.isArray(Args[2]) ? Args[2] : [],

				LanguageContextOf(Args[3]),

				CancellationTokenStub,
			];
		},

		Proxy: "$provideDocumentRangesFormattingEdits",
	},

	$provideDocumentSemanticTokens: {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				SemanticTokensPreviousResultOf(Args[2]),

				CancellationTokenStub,
			];
		},

		Finish: DecodeSemanticTokens,

		Proxy: "$provideDocumentSemanticTokens",
	},

	$provideDocumentSymbols: {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [Handle, Resource, CancellationTokenStub];
		},

		Proxy: "$provideDocumentSymbols",
	},

	$provideEvaluatableExpression: {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				LanguagePositionOf(Args[2]),

				CancellationTokenStub,
			];
		},

		Proxy: "$provideEvaluatableExpression",
	},

	$provideFileDecoration: {
		Build: (Args: any[], Method: string) => {
			const Handle = HandleOf({ handle: Args[0] }, Method);

			const Resources = DecorationResourcesOf(Args, Method);

			return [
				Handle,

				Resources.map((Resource: any, Index: number) => ({
					id: String(Index),

					uri: Resource,
				})),

				CancellationTokenStub,
			];
		},

		Finish: DecorationResultOf,

		Proxy: "$provideDecorations",

		Shape: "ExtHostDecorations",
	},

	$provideFoldingRanges: {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [Handle, Resource, {}, CancellationTokenStub];
		},

		Proxy: "$provideFoldingRanges",
	},

	$provideHover: {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				LanguagePositionOf(Args[2]),

				Args[3],

				CancellationTokenStub,
			];
		},

		Proxy: "$provideHover",
	},

	$provideImplementation: {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				LanguagePositionOf(Args[2]),

				CancellationTokenStub,
			];
		},

		Proxy: "$provideImplementation",
	},

	$provideInlayHints: {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [Handle, Resource, Args[2], CancellationTokenStub];
		},

		Proxy: "$provideInlayHints",
	},

	$provideInlineCompletions: {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				LanguagePositionOf(Args[2]),

				LanguageContextOf(Args[3]),

				CancellationTokenStub,
			];
		},

		Proxy: "$provideInlineCompletions",
	},

	$provideInlineValues: {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				Args[2],

				LanguageContextOf(Args[3]),

				CancellationTokenStub,
			];
		},

		Proxy: "$provideInlineValues",
	},

	$provideLinkedEditingRanges: {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				LanguagePositionOf(Args[2]),

				CancellationTokenStub,
			];
		},

		Proxy: "$provideLinkedEditingRanges",
	},

	$provideMultiDocumentHighlights: {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			const OtherModels = Array.isArray(Args[3])
				? Args[3].map((Each: any) => NormalizeUri(Each))
				: [];

			return [
				Handle,

				Resource,

				LanguagePositionOf(Args[2]),

				OtherModels,

				CancellationTokenStub,
			];
		},

		Proxy: "$provideMultiDocumentHighlights",
	},

	$provideNewSymbolNames: {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [Handle, Resource, Args[2], Args[3], CancellationTokenStub];
		},

		Proxy: "$provideNewSymbolNames",
	},

	$provideOnTypeFormattingEdits: {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				LanguagePositionOf(Args[2]),

				typeof Args[3] === "string" ? Args[3] : "",

				LanguageContextOf(Args[4]),

				CancellationTokenStub,
			];
		},

		Proxy: "$provideOnTypeFormattingEdits",
	},

	$providePasteEdits: {
		Build: (Args: any[], Method: string) => {
			const Handle = HandleOf({ handle: Args[0] }, Method);

			if (typeof Args[1] === "number") {
				return [
					Handle,

					Args[1],

					UriOf({ uri: Args[2] }, Method),

					Array.isArray(Args[3]) ? Args[3] : [],

					Args[4] ?? { items: [] },

					LanguageContextOf(Args[5]),

					CancellationTokenStub,
				];
			}

			return [
				Handle,

				0,

				UriOf({ uri: Args[1] }, Method),

				Array.isArray(Args[2]) ? Args[2] : [],

				Args[3] ?? { items: [] },

				LanguageContextOf(Args[4]),

				CancellationTokenStub,
			];
		},

		Proxy: "$providePasteEdits",
	},

	$provideReferences: {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				LanguagePositionOf(Args[2]),

				LanguageContextOf(Args[3]),

				CancellationTokenStub,
			];
		},

		Proxy: "$provideReferences",
	},

	$provideRenameEdits: {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				LanguagePositionOf(Args[2]),

				typeof Args[3] === "string" ? Args[3] : "",

				CancellationTokenStub,
			];
		},

		Proxy: "$provideRenameEdits",
	},

	$provideSelectionRanges: {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				Array.isArray(Args[2]) ? Args[2] : [],

				CancellationTokenStub,
			];
		},

		Proxy: "$provideSelectionRanges",
	},

	$provideSignatureHelp: {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				LanguagePositionOf(Args[2]),

				LanguageContextOf(Args[3]),

				CancellationTokenStub,
			];
		},

		Proxy: "$provideSignatureHelp",
	},

	$provideStructuralDiff: {
		Build: (Args: any[], Method: string) => {
			const Handle = HandleOf({ handle: Args[0] }, Method);

			const Context = LanguageContextOf(Args[5]);

			return [
				Handle,

				UriOf({ uri: Args[1] }, Method),

				Args[2],

				UriOf({ uri: Args[3] }, Method),

				Args[4],

				{
					changes: Array.isArray(Context.changes)
						? Context.changes
						: [],
				},

				CancellationTokenStub,
			];
		},

		Proxy: "$provideStructuralDiff",
	},

	$provideTypeDefinition: {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				LanguagePositionOf(Args[2]),

				CancellationTokenStub,
			];
		},

		Proxy: "$provideTypeDefinition",
	},

	$provideTypeHierarchySubtypes: {
		Build: (Args: any[], Method: string) => [
			...HierarchyArgsOf(Args, Method),

			CancellationTokenStub,
		],

		Proxy: "$provideTypeHierarchySubtypes",
	},

	$provideTypeHierarchySupertypes: {
		Build: (Args: any[], Method: string) => [
			...HierarchyArgsOf(Args, Method),

			CancellationTokenStub,
		],

		Proxy: "$provideTypeHierarchySupertypes",
	},

	$provideWorkspaceSymbols: {
		Build: (Args: any[], Method: string) => {
			const Handle = HandleOf({ handle: Args[0] }, Method);

			const Search =
				typeof Args[1] === "string"
					? Args[1]
					: typeof Args[1]?.query === "string"
						? Args[1].query
						: "";

			return [Handle, Search, CancellationTokenStub];
		},

		Proxy: "$provideWorkspaceSymbols",
	},

	$resolveRenameLocation: {
		Build: (Args: any[], Method: string) => {
			const [Handle, Resource] = LanguagePair(Args, Method);

			return [
				Handle,

				Resource,

				LanguagePositionOf(Args[2]),

				CancellationTokenStub,
			];
		},

		Proxy: "$resolveRenameLocation",
	},
};

export default LanguageFeatureRoutes;
