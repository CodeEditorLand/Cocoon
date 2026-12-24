/**
 * # Cocoon/Source/Protocol/Reverse/Notebook/Route/NotebookSerializerRequestRoutes.ts: NotebookSerializerRequestRoutes.
 *
 * @module Protocol/Reverse/Notebook/Route/NotebookSerializerRequestRoutes
 */

import { NormalizeUri } from "../../../InitData.js";

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

import CancellationTokenStub from "../../Core/Value/CancellationTokenStub.js";

import ProviderArgumentOf from "../../Provider/Function/ProviderArgumentOf.js";

import ProviderHandleOf from "../../Provider/Function/ProviderHandleOf.js";

import JsonSafe from "../Function/JsonSafe.js";

// ===== End embedding-model notifications and AI settings search =====

// ===== Notebook serializer save and two-way callbacks (append-only) =====
//
// ## Contract
//
// Routes for the notebook MainThread/ExtHost pairs that Mountain now calls,
// verified against the compiled `extHostNotebook*.js`:
//
// - `ExtHostNotebook$saveNotebook` (alias `$saveNotebook`,
//   `notebook.saveNotebook`): request -> `ExtHostNotebook.$saveNotebook(
//   handle, uriComponents, versionId, options, token)`. The reply is the
//   file-stat DTO (`JsonSafe`), or the ext host's `NotebookSaveError`/
//   `FileOperationError` rejection.
// - `ExtHostNotebookKernels$provideKernelSourceActions` (alias
//   `$provideKernelSourceActions`, `notebook.provideKernelSourceActions`):
//   request -> `ExtHostNotebookKernels.$provideKernelSourceActions(handle,
//   token)`; answers the `NotebookKernelSourceAction` DTO array (empty when
//   the provider handle is unknown).
// - `ExtHostNotebookKernels$provideVariables` (alias `$provideVariables`,
//   `notebook.provideVariables`): request ->
//   `ExtHostNotebookKernels.$provideVariables(handle, requestId,
//   notebookUri, parentId, kind, start, token)`; a null/absent `parentId`
//   is passed as `undefined` (root request), `kind` defaults to `"indexed"`,
//   and the ext host streams each variable back through `$receiveVariable`.
// - `ExtHostNotebookRenderers$postRendererMessage` (alias
//   `$postRendererMessage`, `notebook.postRendererMessage`): notification ->
//   `ExtHostNotebookRenderers.$postRendererMessage(editorId, rendererId,
//   message)`.
// - `$acceptEditorViewColumns`: unprefixed alias for the existing
//   `ExtHostNotebookEditors$acceptEditorViewColumns(data)` route; the bare
//   `$acceptModelChanged`, `$acceptDirtyStateChanged`, `$acceptModelSaved`
//   and `$acceptEditorPropertiesChanged` names stay owned by the
//   text-document / editor routes.
//
// State machine: Opened -> Hydrated -> Edited -> Saved -> Closed. Mountain
// `MainThreadNotebooks` (`trySaveNotebook` -> `SaveNotebook`) sends
// `ExtHostNotebook$notebookToData` with the stored cells and passes the
// resulting bytes to Sky's `sky://workspace/save`; kernel source actions and
// variables are pulled through the two kernel routes above; renderer
// messages are sent through `$postRendererMessage`.
//
// Limits:
// - `ExtHostNotebookKernels$provideVariables` is fire-and-await: its reply
//   is `undefined` and variables arrive later through the existing
//   `receiveVariable` notification route, so a caller reading only the reply
//   sees no variables.
// - `ExtHostNotebook$saveNotebook` passes through the vanilla ext-host save
//   (the ext host serializes and writes through its own file system);
//   Mountain's own save path uses `$notebookToData` instead.

const NotebookSerializerRequestRoutes: Record<string, ReverseRoute> = {
	ExtHostNotebook$saveNotebook: {
		Kind: "Request",

		Proxy: "$saveNotebook",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = ProviderHandleOf(
				ProviderArgumentOf(Payload, 0, "handle"),

				"ExtHostNotebook$saveNotebook",
			);

			const UriRaw =
				ProviderArgumentOf(Payload, 1, "uri") ??
				ProviderArgumentOf(Payload, 1, "uriComponents");

			const VersionId = ProviderArgumentOf(Payload, 2, "versionId") ?? 0;

			const Options = ProviderArgumentOf(Payload, 3, "options") ?? {};

			const Notebook = ProxyOf(State, "ExtHostNotebook");

			const Answer = await Notebook.$saveNotebook(
				Handle,

				NormalizeUri(UriRaw),

				VersionId,

				Options,

				CancellationTokenStub,
			);

			return JsonSafe(Answer);
		},

		Shape: "ExtHostNotebook",
	},

	ExtHostNotebookKernels$provideKernelSourceActions: {
		Kind: "Request",

		Proxy: "$provideKernelSourceActions",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = ProviderHandleOf(
				ProviderArgumentOf(Payload, 0, "handle"),

				"ExtHostNotebookKernels$provideKernelSourceActions",
			);

			const Kernels = ProxyOf(State, "ExtHostNotebookKernels");

			return Kernels.$provideKernelSourceActions(
				Handle,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostNotebookKernels",
	},

	ExtHostNotebookKernels$provideVariables: {
		Kind: "Request",

		Proxy: "$provideVariables",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = ProviderHandleOf(
				ProviderArgumentOf(Payload, 0, "handle"),

				"ExtHostNotebookKernels$provideVariables",
			);

			const RequestId = ProviderArgumentOf(Payload, 1, "requestId") ?? "";

			const UriRaw =
				ProviderArgumentOf(Payload, 2, "notebookUri") ??
				ProviderArgumentOf(Payload, 2, "uri");

			const ParentRaw = ProviderArgumentOf(Payload, 3, "parentId");

			const ParentId =
				ParentRaw === null || ParentRaw === undefined
					? undefined
					: ParentRaw;

			const KindRaw = ProviderArgumentOf(Payload, 4, "kind");

			const Kind =
				KindRaw === "named" || KindRaw === "indexed"
					? KindRaw
					: "indexed";

			const Start = ProviderArgumentOf(Payload, 5, "start") ?? 0;

			const Kernels = ProxyOf(State, "ExtHostNotebookKernels");

			await Kernels.$provideVariables(
				Handle,

				RequestId,

				NormalizeUri(UriRaw),

				ParentId,

				Kind,

				Start,

				CancellationTokenStub,
			);

			return undefined;
		},

		Shape: "ExtHostNotebookKernels",
	},
};

NotebookSerializerRequestRoutes["$saveNotebook"] =
	NotebookSerializerRequestRoutes["ExtHostNotebook$saveNotebook"]!;

NotebookSerializerRequestRoutes["notebook.saveNotebook"] =
	NotebookSerializerRequestRoutes["ExtHostNotebook$saveNotebook"]!;

NotebookSerializerRequestRoutes["$provideKernelSourceActions"] =
	NotebookSerializerRequestRoutes[
		"ExtHostNotebookKernels$provideKernelSourceActions"
	]!;

NotebookSerializerRequestRoutes["notebook.provideKernelSourceActions"] =
	NotebookSerializerRequestRoutes[
		"ExtHostNotebookKernels$provideKernelSourceActions"
	]!;

NotebookSerializerRequestRoutes["$provideVariables"] =
	NotebookSerializerRequestRoutes["ExtHostNotebookKernels$provideVariables"]!;

NotebookSerializerRequestRoutes["notebook.provideVariables"] =
	NotebookSerializerRequestRoutes["ExtHostNotebookKernels$provideVariables"]!;

export default NotebookSerializerRequestRoutes;
