/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests.ts: ReverseRequests.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests
 */

import { GrpcError, GrpcStatus } from "../../../Server.js";

import { NormalizeUri } from "../../../InitData.js";

import { DecorationProviderEntries, ResolveQuickInputInput, ResolveQuickInputShow, UriHandlerEntries, WaitForQuickInputEvents, WaitForTestEvents } from "../../../Relay.js";

import ActivateRoute from "../../Activate/Route/ActivateRoute.js";

import CommentsLfAuthAuthRequestRoutes from "../../Comments/Auth/Route/CommentsLfAuthAuthRequestRoutes.js";

import CommentsLfAuthCommentRequestRoutes from "../../Comments/Comment/Route/CommentsLfAuthCommentRequestRoutes.js";

import CommentsLfAuthNotebookRequestRoutes from "../../Comments/Notebook/Route/CommentsLfAuthNotebookRequestRoutes.js";

import ActivationEventOf from "../../Configuration/Delta/Function/ActivationEventOf.js";

import ActivationKindOf from "../../Configuration/Delta/Function/ActivationKindOf.js";

import DecorationRequestsOf from "../../Configuration/Delta/Function/DecorationRequestsOf.js";

import ExtensionDeltaOf from "../../Configuration/Delta/Function/ExtensionDeltaOf.js";

import TimeoutOf from "../../Configuration/Delta/Function/TimeoutOf.js";

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import CallRoute from "../../Core/Dispatch/Function/CallRoute.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

import FocusDtoOf from "../../Core/Identity/Function/FocusDtoOf.js";

import HandleOf from "../../Core/Identity/Function/HandleOf.js";

import OperationUuidOf from "../../Core/Identity/Function/OperationUuidOf.js";

import ScmHandleOf from "../../Core/Identity/Function/ScmHandleOf.js";

import SessionIdOf from "../../Core/Identity/Function/SessionIdOf.js";

import StringListOf from "../../Core/Identity/Function/StringListOf.js";

import TreeViewIdOf from "../../Core/Identity/Function/TreeViewIdOf.js";

import UriOf from "../../Core/Identity/Function/UriOf.js";

import ViewIdOf from "../../Core/Identity/Function/ViewIdOf.js";

import CancellationTokenStub from "../../Core/Value/CancellationTokenStub.js";

import CustomEditorDocumentOf from "../../CustomEditor/Function/CustomEditorDocumentOf.js";

import CustomEditorRequestRoutes from "../../CustomEditor/Route/CustomEditorRequestRoutes.js";

import DebugAdapterMessageOf from "../../Debug/Function/DebugAdapterMessageOf.js";

import DebugConfigurationsArgumentsOf from "../../Debug/Function/DebugConfigurationsArgumentsOf.js";

import DebugHandleOf from "../../Debug/Function/DebugHandleOf.js";

import DebugResolveArgumentsOf from "../../Debug/Function/DebugResolveArgumentsOf.js";

import DebugSessionArgumentsOf from "../../Debug/Function/DebugSessionArgumentsOf.js";

import DebugSessionDtoOf from "../../Debug/Function/DebugSessionDtoOf.js";

import DebugStopHandleOf from "../../Debug/Function/DebugStopHandleOf.js";

import DebugSubstituteArgumentsOf from "../../Debug/Function/DebugSubstituteArgumentsOf.js";

import RequiredUriOf from "../../Documents/Function/RequiredUriOf.js";

import WillFileOperationRequestRoutes from "../../Documents/Route/WillFileOperationRequestRoutes.js";

import DecodeBase64Bytes from "../../FileSystem/Buffer/Function/DecodeBase64Bytes.js";

import EncodeBufferReply from "../../FileSystem/Buffer/Function/EncodeBufferReply.js";

import WrapVSBuffer from "../../FileSystem/Buffer/Function/WrapVSBuffer.js";

import FsFdOf from "../../FileSystem/Fs/Function/FsFdOf.js";

import FsHandleOf from "../../FileSystem/Fs/Function/FsHandleOf.js";

import FsNumberFieldOf from "../../FileSystem/Fs/Function/FsNumberFieldOf.js";

import FsOptionsOf from "../../FileSystem/Fs/Function/FsOptionsOf.js";

import FsRecordOf from "../../FileSystem/Fs/Function/FsRecordOf.js";

import FsSessionOf from "../../FileSystem/Fs/Function/FsSessionOf.js";

import FsUriOf from "../../FileSystem/Fs/Function/FsUriOf.js";

import LanguageFeatureRequests from "../../Language/Feature/Function/LanguageFeatureRequests.js";

import LanguageFeatureLifecycleRequestRoutes from "../../Language/Route/LanguageFeatureLifecycleRequestRoutes.js";

import SemanticTokenRoutes from "../../Language/SemanticToken/Route/SemanticTokenRoutes.js";

import LowFrequencyCallbackRequestRoutes from "../../LowFrequency/Route/LowFrequencyCallbackRequestRoutes.js";

import AuthMcpRequestRoutes from "../../Mcp/Auth/Route/AuthMcpRequestRoutes.js";

import TrustMcpRequestRoutes from "../../Mcp/Trust/Route/TrustMcpRequestRoutes.js";

import LanguageModelNotebookRequestRoutes from "../../Notebook/LanguageModel/Route/LanguageModelNotebookRequestRoutes.js";

import NotebookSerializerRequestRoutes from "../../Notebook/Route/NotebookSerializerRequestRoutes.js";

import ProviderRequestRoutes from "../../Provider/Route/ProviderRequestRoutes.js";

import QuickInputSessionOf from "../../QuickInput/Function/QuickInputSessionOf.js";

import QuickInputValueOf from "../../QuickInput/Function/QuickInputValueOf.js";

import ScmHistoryRoutes from "../../SCM/History/Value/ScmHistoryRoutes.js";

import ScmRequestRoutes from "../../SCM/Route/ScmRequestRoutes.js";

import SearchRequests from "../../Search/Function/SearchRequests.js";

import StartSearchRequestRoutes from "../../Search/Route/StartSearchRequestRoutes.js";

import TaskFlowRequestRoutes from "../../TaskFlow/Route/TaskFlowRequestRoutes.js";

import TerminalRequests from "../../Terminal/Route/TerminalRequests.js";

import ControllerIdOf from "../../Testing/Function/ControllerIdOf.js";

import LevelsOf from "../../Testing/Function/LevelsOf.js";

import ProfileIdOf from "../../Testing/Function/ProfileIdOf.js";

import RunControllerTestsOf from "../../Testing/Function/RunControllerTestsOf.js";

import TestIdOf from "../../Testing/Function/TestIdOf.js";

import TestRequestsOf from "../../Testing/Function/TestRequestsOf.js";

import TestRunnerRequestRoutes from "../../Testing/Route/TestRunnerRequestRoutes.js";

import TestingRequestRoutes from "../../Testing/Route/TestingRequestRoutes.js";

import TreeChildrenOf from "../../Tree/Function/TreeChildrenOf.js";

import TreeItemHandleOf from "../../Tree/Function/TreeItemHandleOf.js";

import TreeItemOf from "../../Tree/Function/TreeItemOf.js";

import UriOpenerRequestRoutes from "../../UriOpener/Route/UriOpenerRequestRoutes.js";

import DeserializeWebviewPanelOf from "../../Webview/Function/DeserializeWebviewPanelOf.js";

import NoteWebviewDisposed from "../../Webview/Function/NoteWebviewDisposed.js";

import NoteWebviewResolved from "../../Webview/Function/NoteWebviewResolved.js";

import WebviewInitDataOf from "../../Webview/Function/WebviewInitDataOf.js";

import ExtHostCallbackRequestRoutes from "../../Workbench/ExtHostCallback/Route/ExtHostCallbackRequestRoutes.js";

import WorkbenchCallbackRequestRoutes from "../../Workbench/Route/WorkbenchCallbackRequestRoutes.js";

import "../../Workbench/State/WorkbenchCallbackAliases.js";

/** Reverse request table keyed by Mountain method name. */

const ReverseRequests: Readonly<Record<string, ReverseRoute>> = {
	$activateByEvent: {
		Kind: "Request",

		Proxy: "$activateByEvent",

		Run: async (Payload: any, State: ReverseState) => {
			const Event = ActivationEventOf(Payload);

			const ExtensionService = ProxyOf(
				State,

				"ExtHostExtensionService",
			);

			await ExtensionService.$activateByEvent(
				Event,

				ActivationKindOf(Payload),
			);

			return undefined;
		},

		Shape: "ExtHostExtensionService",
	},

	$deltaExtensions: {
		Kind: "Request",

		Proxy: "$deltaExtensions",

		Run: async (Payload: any, State: ReverseState) => {
			const ExtensionService = ProxyOf(
				State,

				"ExtHostExtensionService",
			);

			await ExtensionService.$deltaExtensions(ExtensionDeltaOf(Payload));

			return undefined;
		},

		Shape: "ExtHostExtensionService",
	},

	"webview.resolveView": {
		Kind: "Request",

		Proxy: "$resolveWebviewView",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "webview.resolveView";

			const Handle = HandleOf(Payload, Method);

			const ViewId = ViewIdOf(Payload, Method);

			const Title =
				typeof Payload?.title === "string" ? Payload.title : "";

			const StateValue = Payload?.state;

			const Views = ProxyOf(State, "ExtHostWebviewViews");

			await Views.$resolveWebviewView(
				Handle,

				ViewId,

				Title,

				StateValue,

				CancellationTokenStub,
			);

			NoteWebviewResolved(State, {
				Handle,

				Kind: "view",

				Position: 0,

				State: StateValue,

				Title,

				ViewId,
			});

			const Key = String(Handle);

			State.ResolvedViews.add(Key);

			if (State.PendingDispose.delete(Key)) {
				State.PendingVisibility.delete(Key);

				await Views.$disposeWebviewView(Handle);

				NoteWebviewDisposed(State, Handle, true);

				State.ResolvedViews.delete(Key);

				return undefined;
			}

			const PendingVisible = State.PendingVisibility.get(Key);

			if (PendingVisible !== undefined) {
				State.PendingVisibility.delete(Key);

				await Views.$onDidChangeWebviewViewVisibility(
					Handle,

					PendingVisible,
				);
			}

			return undefined;
		},

		Shape: "ExtHostWebviewViews",
	},

	"tree.handleDrag": {
		Kind: "Request",

		Proxy: "$handleDrag",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "tree.handleDrag";

			const SourceViewId = TreeViewIdOf(Payload, Method, "sourceViewId");

			const Handles = StringListOf(Payload?.sourceTreeItemHandles) ?? [];

			const OperationUuid = OperationUuidOf(Payload, Method);

			const TreeViews = ProxyOf(State, "ExtHostTreeViews");

			return TreeViews.$handleDrag(
				SourceViewId,

				Handles,

				OperationUuid,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostTreeViews",
	},

	"tree.handleDrop": {
		Kind: "Request",

		Proxy: "$handleDrop",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "tree.handleDrop";

			const DestinationViewId = TreeViewIdOf(
				Payload,

				Method,

				"destinationViewId",
			);

			const RawRequestId = Payload?.requestId ?? Payload?.requestID;

			const RequestId = Number(RawRequestId ?? 0);

			if (!Number.isFinite(RequestId)) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					`Cocoon:Reverse:InvalidRequestId:${Method}`,
				);
			}

			const TransferRaw =
				Payload?.treeDataTransfer ??
				Payload?.treeDataTransferDTO ??
				Payload?.dataTransfer;

			const TreeDataTransfer =
				TransferRaw &&
				typeof TransferRaw === "object" &&
				!Array.isArray(TransferRaw)
					? TransferRaw
					: { items: [] };

			const TargetHandle =
				Payload?.targetHandle ?? Payload?.targetItemHandle ?? undefined;

			const OperationUuid =
				typeof Payload?.operationUuid === "string" &&
				Payload.operationUuid.length > 0
					? Payload.operationUuid
					: undefined;

			const SourceViewIdRaw = Payload?.sourceViewId;

			const SourceViewId =
				(typeof SourceViewIdRaw === "string" ||
					typeof SourceViewIdRaw === "number") &&
				String(SourceViewIdRaw).length > 0
					? String(SourceViewIdRaw)
					: undefined;

			const SourceTreeItemHandles = StringListOf(
				Payload?.sourceTreeItemHandles,
			);

			const TreeViews = ProxyOf(State, "ExtHostTreeViews");

			return TreeViews.$handleDrop(
				DestinationViewId,

				RequestId,

				TreeDataTransfer,

				TargetHandle,

				CancellationTokenStub,

				OperationUuid,

				SourceViewId,

				SourceTreeItemHandles,
			);
		},

		Shape: "ExtHostTreeViews",
	},

	"scm.provideOriginalResource": {
		Kind: "Request",

		Proxy: "$provideOriginalResource",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "scm.provideOriginalResource";

			const Handle = ScmHandleOf(Payload, Method);

			const Uri = UriOf(Payload, Method);

			const SCM = ProxyOf(State, "ExtHostSCM");

			return SCM.$provideOriginalResource(
				Handle,

				Uri,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostSCM",
	},

	// Secondary SCM quick-diff provider (`SourceControl.secondaryQuickDiffProvider`)
	// and contributed quick-diff providers (`workspace.registerQuickDiffProvider`)
	// live in two different ext-host namespaces. Sky calls these wire names; the
	// vanilla `ExtHostSCM$*` / `ExtHostQuickDiff$*` spellings are accepted too.
	"scm.provideSecondaryOriginalResource": {
		Kind: "Request",

		Proxy: "$provideSecondaryOriginalResource",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "scm.provideSecondaryOriginalResource";

			const Handle = ScmHandleOf(Payload, Method);

			const Uri = UriOf(Payload, Method);

			const SCM = ProxyOf(State, "ExtHostSCM");

			return SCM.$provideSecondaryOriginalResource(
				Handle,

				Uri,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostSCM",
	},

	ExtHostSCM$provideSecondaryOriginalResource: {
		Kind: "Request",

		Proxy: "$provideSecondaryOriginalResource",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostSCM$provideSecondaryOriginalResource";

			const Handle = ScmHandleOf(Payload, Method);

			const Uri = UriOf(Payload, Method);

			const SCM = ProxyOf(State, "ExtHostSCM");

			return SCM.$provideSecondaryOriginalResource(
				Handle,

				Uri,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostSCM",
	},

	ExtHostSCM$provideOriginalResource: {
		Kind: "Request",

		Proxy: "$provideOriginalResource",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostSCM$provideOriginalResource";

			const Handle = ScmHandleOf(Payload, Method);

			const Uri = UriOf(Payload, Method);

			const SCM = ProxyOf(State, "ExtHostSCM");

			return SCM.$provideOriginalResource(
				Handle,

				Uri,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostSCM",
	},

	"quickDiff.provideOriginalResource": {
		Kind: "Request",

		Proxy: "$provideOriginalResource",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "quickDiff.provideOriginalResource";

			const Handle = ScmHandleOf(Payload, Method);

			const Uri = UriOf(Payload, Method);

			const QuickDiff = ProxyOf(State, "ExtHostQuickDiff");

			return QuickDiff.$provideOriginalResource(
				Handle,

				Uri,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostQuickDiff",
	},

	ExtHostQuickDiff$provideOriginalResource: {
		Kind: "Request",

		Proxy: "$provideOriginalResource",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostQuickDiff$provideOriginalResource";

			const Handle = ScmHandleOf(Payload, Method);

			const Uri = UriOf(Payload, Method);

			const QuickDiff = ProxyOf(State, "ExtHostQuickDiff");

			return QuickDiff.$provideOriginalResource(
				Handle,

				Uri,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostQuickDiff",
	},

	"scm.provideHistoryItems": {
		Kind: "Request",

		Proxy: "$provideHistoryItems",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "scm.provideHistoryItems";

			const Handle = ScmHandleOf(Payload, Method);

			const Options = Payload?.options ?? Payload?.optionsDto ?? {};

			const SCM = ProxyOf(State, "ExtHostSCM");

			return SCM.$provideHistoryItems(
				Handle,

				Options,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostSCM",
	},

	"scm.provideArtifactGroups": {
		Kind: "Request",

		Proxy: "$provideArtifactGroups",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "scm.provideArtifactGroups";

			const Handle = ScmHandleOf(Payload, Method);

			const SCM = ProxyOf(State, "ExtHostSCM");

			return SCM.$provideArtifactGroups(Handle, CancellationTokenStub);
		},

		Shape: "ExtHostSCM",
	},

	"scm.provideArtifacts": {
		Kind: "Request",

		Proxy: "$provideArtifacts",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "scm.provideArtifacts";

			const Handle = ScmHandleOf(Payload, Method);

			const Group =
				Payload?.group ??
				Payload?.groupId ??
				Payload?.groupHandle ??
				"";

			const SCM = ProxyOf(State, "ExtHostSCM");

			return SCM.$provideArtifacts(
				Handle,

				Group,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostSCM",
	},

	"scm.validateInput": {
		Kind: "Request",

		Proxy: "$validateInput",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "scm.validateInput";

			const Handle = ScmHandleOf(Payload, Method);

			const Value =
				typeof Payload?.value === "string" ? Payload.value : "";

			const CursorPosition =
				typeof Payload?.cursorPosition === "number" &&
				Number.isFinite(Payload.cursorPosition)
					? Payload.cursorPosition
					: typeof Payload?.position === "number" &&
						  Number.isFinite(Payload.position)
						? Payload.position
						: 0;

			const SCM = ProxyOf(State, "ExtHostSCM");

			return SCM.$validateInput(Handle, Value, CursorPosition);
		},

		Shape: "ExtHostSCM",
	},

	"webview.deserialize": {
		Kind: "Request",

		Proxy: "$deserializeWebviewPanel",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "webview.deserialize";

			const Handle = HandleOf(Payload, Method);

			const ViewTypeRaw = Payload?.viewType ?? Payload?.viewId;

			if (typeof ViewTypeRaw !== "string" || ViewTypeRaw.length === 0) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					`Cocoon:Reverse:MissingViewType:${Method}`,
				);
			}

			const InitData = WebviewInitDataOf(
				Payload?.initData ?? Payload?.data,
			);

			const Position =
				typeof Payload?.position === "number" &&
				Number.isFinite(Payload.position) &&
				Payload.position >= 0
					? Payload.position
					: 0;

			const Panels = ProxyOf(State, "ExtHostWebviewPanels");

			await Panels.$deserializeWebviewPanel(
				Handle,

				ViewTypeRaw,

				InitData,

				Position,
			);

			NoteWebviewResolved(State, {
				Handle,

				Kind: "panel",

				Position,

				Title: InitData?.title ?? "",

				ViewType: ViewTypeRaw,
			});

			return undefined;
		},

		Shape: "ExtHostWebviewPanels",
	},

	ExtHostCustomEditors$onSaveCustomDocument: {
		Kind: "Request",

		Proxy: "$onSave",

		Run: async (Payload: any, State: ReverseState) => {
			const { Resource, ViewType } = CustomEditorDocumentOf(
				Payload,

				"ExtHostCustomEditors$onSaveCustomDocument",
			);

			const CustomEditors = ProxyOf(State, "ExtHostCustomEditors");

			await CustomEditors.$onSave(
				Resource,

				ViewType,

				CancellationTokenStub,
			);

			return undefined;
		},

		Shape: "ExtHostCustomEditors",
	},

	"debug.focusStackFrame": {
		Kind: "Request",

		Proxy: "$acceptStackFrameFocus",

		Run: async (Payload: any, State: ReverseState) => {
			const Focus = FocusDtoOf(Payload, "debug.focusStackFrame");

			const Debug = ProxyOf(State, "ExtHostDebugService");

			await Debug.$acceptStackFrameFocus(Focus);

			return undefined;
		},

		Shape: "ExtHostDebugService",
	},

	// ---- Sky workbench UI: decorations, URI dispatch, testing, quick input ----
	"decorations.provide": {
		Kind: "Request",

		Proxy: "$provideDecorations",

		Run: async (Payload: any, State: ReverseState) => {
			const { Handles, Requests } = DecorationRequestsOf(Payload);

			if (Requests.length === 0) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					"Cocoon:Reverse:MissingUri:decorations.provide",
				);
			}

			const Decorations = ProxyOf(State, "ExtHostDecorations");

			let Candidates =
				Handles.length > 0
					? Handles
					: DecorationProviderEntries().map((Entry) => Entry.Handle);

			if (Candidates.length === 0) {
				Candidates = Array.from(
					{ length: 16 },

					(_Value, Index) => Index,
				);
			}

			const Merged: Record<string, unknown> = {};

			let Succeeded = 0;

			let FirstFailure: unknown;

			await Promise.all(
				Candidates.map(async (Handle) => {
					try {
						const Part = await Decorations.$provideDecorations(
							Handle,

							Requests,

							CancellationTokenStub,
						);

						if (Part && typeof Part === "object") {
							Object.assign(Merged, Part);
						}

						Succeeded += 1;
					} catch (Failure: unknown) {
						/* skip a provider that unregistered or failed */
						if (FirstFailure === undefined) {
							FirstFailure = Failure;
						}
					}
				}),
			);

			if (Succeeded === 0 && FirstFailure !== undefined) {
				const Detail =
					FirstFailure instanceof Error
						? FirstFailure.message
						: String(FirstFailure);

				throw new GrpcError(
					GrpcStatus.Internal,

					`Cocoon:Reverse:DecorationsFailed:decorations.provide:${Detail}`,
				);
			}

			return Merged;
		},

		Shape: "ExtHostDecorations",
	},

	"uri.handle": {
		Kind: "Request",

		Proxy: "$handleExternalUri",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "uri.handle";

			const RawUri =
				typeof Payload === "string"
					? Payload
					: (Payload?.uri ??
						Payload?.uriComponents ??
						Payload?.resource);

			const Uri = NormalizeUri(RawUri);

			if (
				!Uri ||
				typeof Uri !== "object" ||
				typeof Uri.scheme !== "string" ||
				typeof Uri.path !== "string"
			) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					`Cocoon:Reverse:MissingUri:${Method}`,
				);
			}

			let Handle: number | undefined;

			const RawHandle =
				typeof Payload === "object" ? Payload?.handle : undefined;

			if (typeof RawHandle === "number" && Number.isFinite(RawHandle)) {
				Handle = RawHandle;
			} else if (
				typeof RawHandle === "string" &&
				/^\d+$/.test(RawHandle)
			) {
				Handle = Number(RawHandle);
			}

			if (Handle === undefined) {
				const RawExtension =
					(typeof Payload === "object"
						? (Payload?.extensionId ??
							Payload?.extension ??
							Payload?.authority)
						: undefined) ??
					Uri.authority ??
					"";

				const ExtensionId = String(
					RawExtension?.value ?? RawExtension?.Value ?? RawExtension,
				).toLowerCase();

				const Match = UriHandlerEntries().find(
					(Entry) => Entry.ExtensionId.toLowerCase() === ExtensionId,
				);

				if (!Match) {
					throw new GrpcError(
						GrpcStatus.InvalidArgument,

						`Cocoon:Reverse:MissingHandle:${Method}`,
					);
				}

				Handle = Match.Handle;
			}

			const Urls = ProxyOf(State, "ExtHostUrls");

			return Urls.$handleExternalUri(Handle, Uri);
		},

		Shape: "ExtHostUrls",
	},

	"test.runTests": {
		Kind: "Request",

		Proxy: "$runControllerTests",

		Run: async (Payload: any, State: ReverseState) => {
			const Testing = ProxyOf(State, "ExtHostTesting");

			return Testing.$runControllerTests(
				TestRequestsOf(Payload),

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostTesting",
	},

	"test.refreshTests": {
		Kind: "Request",

		Proxy: "$refreshTests",

		Run: async (Payload: any, State: ReverseState) => {
			const Testing = ProxyOf(State, "ExtHostTesting");

			return Testing.$refreshTests(
				ControllerIdOf(Payload, "test.refreshTests"),

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostTesting",
	},

	"test.syncTests": {
		Kind: "Request",

		Proxy: "$syncTests",

		Run: async (_Payload: any, State: ReverseState) => {
			const Testing = ProxyOf(State, "ExtHostTesting");

			return Testing.$syncTests();
		},

		Shape: "ExtHostTesting",
	},

	"test.configureRunProfile": {
		Kind: "Request",

		Proxy: "$configureRunProfile",

		Run: async (Payload: any, State: ReverseState) => {
			const Testing = ProxyOf(State, "ExtHostTesting");

			return Testing.$configureRunProfile(
				ControllerIdOf(Payload, "test.configureRunProfile"),

				ProfileIdOf(Payload, "test.configureRunProfile"),
			);
		},

		Shape: "ExtHostTesting",
	},

	"test.startContinuousRun": {
		Kind: "Request",

		Proxy: "$startContinuousRun",

		Run: async (Payload: any, State: ReverseState) => {
			const Testing = ProxyOf(State, "ExtHostTesting");

			// The ext-host method resolves only when the run's cancellation
			// token fires. Hold the reverse request open with the per-request
			// token so Mountain's `CancelOperation` cancels the ext-host
			// continuous run and releases this route with the ext host's
			// per-request result envelope.
			return Testing.$startContinuousRun(
				TestRequestsOf(Payload),

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostTesting",
	},

	"test.expandTest": {
		Kind: "Request",

		Proxy: "$expandTest",

		Run: async (Payload: any, State: ReverseState) => {
			const Testing = ProxyOf(State, "ExtHostTesting");

			return Testing.$expandTest(
				TestIdOf(Payload, "test.expandTest"),

				LevelsOf(Payload),
			);
		},

		Shape: "ExtHostTesting",
	},

	"test.getRelatedCode": {
		Kind: "Request",

		Proxy: "$getCodeRelatedToTest",

		Run: async (Payload: any, State: ReverseState) => {
			const Testing = ProxyOf(State, "ExtHostTesting");

			return Testing.$getCodeRelatedToTest(
				TestIdOf(Payload, "test.getRelatedCode"),

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostTesting",
	},

	"test.poll": {
		Kind: "Request",

		Proxy: "$pollTests",

		Run: async (Payload: any) => ({
			events: await WaitForTestEvents(TimeoutOf(Payload)),
		}),

		Shape: "ExtHostTesting",
	},

	"quickInput.poll": {
		Kind: "Request",

		Proxy: "$pollQuickInput",

		Run: async (Payload: any) => ({
			events: await WaitForQuickInputEvents(TimeoutOf(Payload)),
		}),

		Shape: "ExtHostQuickOpen",
	},

	"quickInput.resolveShow": {
		Kind: "Request",

		Proxy: "$resolveShow",

		Run: async (Payload: any, State: ReverseState) => {
			const Instance = SessionIdOf(Payload, "quickInput.resolveShow");

			const Result = Object.prototype.hasOwnProperty.call(
				Payload ?? {},

				"result",
			)
				? Payload.result
				: (Payload?.value ?? null);

			const Resolved = ResolveQuickInputShow(Instance, Result ?? null);

			if (Resolved) {
				State.QuickInput.ResolvedShows += 1;

				const Session = QuickInputSessionOf(State, Instance);

				Session.Visible = false;

				Session.Hidden = true;
			}

			return { resolved: Resolved };
		},

		Shape: "ExtHostQuickOpen",
	},

	"quickInput.resolveInput": {
		Kind: "Request",

		Proxy: "$resolveInput",

		Run: async (Payload: any, State: ReverseState) => {
			const RequestId = SessionIdOf(Payload, "quickInput.resolveInput");

			const Raw = Object.prototype.hasOwnProperty.call(
				Payload ?? {},

				"value",
			)
				? Payload.value
				: Payload?.result;

			const Resolved = ResolveQuickInputInput(
				RequestId,

				Raw === null ? undefined : Raw,
			);

			if (Resolved) State.QuickInput.ResolvedInputs += 1;

			return { resolved: Resolved };
		},

		Shape: "ExtHostQuickOpen",
	},

	"quickInput.validate": CallRoute(
		"Request",

		"ExtHostQuickOpen",

		"$validateInput",

		(Payload: any, State: ReverseState) => {
			State.QuickInput.Validations += 1;

			return [QuickInputValueOf(Payload)];
		},
	),

	// =====================================================================
	// Mountain document-content / tree / status-bar / commands /
	// authentication / debug reverse requests (non-language-feature families).
	// =====================================================================

	$provideTextDocumentContent: {
		Kind: "Request",

		Proxy: "$provideTextDocumentContent",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$provideTextDocumentContent";

			let HandleRaw: any;

			let UriRaw: any;

			if (Array.isArray(Payload)) {
				if (Payload.length >= 2) {
					HandleRaw = Payload[0];

					UriRaw = Payload[1];
				} else {
					UriRaw = Payload[0];
				}
			} else if (Payload && typeof Payload === "object") {
				HandleRaw = Payload.handle ?? Payload.providerHandle;

				UriRaw =
					Payload.uri ?? Payload.uriComponents ?? Payload.resource;
			}

			if (HandleRaw === undefined || HandleRaw === null) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					`Cocoon:Reverse:MissingHandle:${Method}`,
				);
			}

			const Handle = HandleOf({ handle: HandleRaw }, Method);

			const Uri = RequiredUriOf(UriRaw, Method);

			const Providers = ProxyOf(
				State,

				"ExtHostDocumentContentProviders",
			);

			return Providers.$provideTextDocumentContent(Handle, Uri);
		},

		Shape: "ExtHostDocumentContentProviders",
	},

	$provideTreeChildren: {
		Kind: "Request",

		Proxy: "$getChildren",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$provideTreeChildren";

			const ViewId = TreeViewIdOf(Payload, Method, "viewId");

			const ItemHandle = TreeItemHandleOf(Payload);

			const TreeViews = ProxyOf(State, "ExtHostTreeViews");

			const Result = await TreeViews.$getChildren(
				ViewId,

				ItemHandle ? [ItemHandle] : undefined,
			);

			return { items: TreeChildrenOf(Result) };
		},

		Shape: "ExtHostTreeViews",
	},

	$getChildren: {
		Kind: "Request",

		Proxy: "$getChildren",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$getChildren";

			const ViewIdRaw = Array.isArray(Payload)
				? Payload[0]
				: (Payload?.viewId ??
					Payload?.viewID ??
					Payload?.view_identifier);

			if (
				(typeof ViewIdRaw !== "string" &&
					typeof ViewIdRaw !== "number") ||
				String(ViewIdRaw).length === 0
			) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					`Cocoon:Reverse:MissingViewId:${Method}`,
				);
			}

			const RawHandles = Array.isArray(Payload)
				? Payload[1]
				: (Payload?.treeItemHandles ??
					Payload?.handles ??
					Payload?.treeItemHandle ??
					Payload?.elementHandle);

			let Handles: string[] = [];

			if (Array.isArray(RawHandles)) {
				Handles = StringListOf(RawHandles) ?? [];
			} else if (
				(typeof RawHandles === "string" ||
					typeof RawHandles === "number") &&
				String(RawHandles).length > 0
			) {
				Handles = [String(RawHandles)];
			}

			const TreeViews = ProxyOf(State, "ExtHostTreeViews");

			const Result = await TreeViews.$getChildren(
				String(ViewIdRaw),

				Handles.length > 0 ? Handles : undefined,
			);

			return { items: TreeChildrenOf(Result) };
		},

		Shape: "ExtHostTreeViews",
	},

	ExtHostTreeView$getChildren: {
		Kind: "Request",

		Proxy: "$getChildren",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostTreeView$getChildren";

			const ViewIdRaw = Array.isArray(Payload)
				? Payload[0]
				: (Payload?.viewId ??
					Payload?.view_identifier ??
					Payload?.viewID);

			if (
				(typeof ViewIdRaw !== "string" &&
					typeof ViewIdRaw !== "number") ||
				String(ViewIdRaw).length === 0
			) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					`Cocoon:Reverse:MissingViewId:${Method}`,
				);
			}

			const ItemHandle = TreeItemHandleOf(Payload);

			const TreeViews = ProxyOf(State, "ExtHostTreeViews");

			const Result = await TreeViews.$getChildren(
				String(ViewIdRaw),

				ItemHandle ? [ItemHandle] : undefined,
			);

			return TreeChildrenOf(Result);
		},

		Shape: "ExtHostTreeViews",
	},

	ExtHostStatusBar$ProvideStatusbarTooltip: {
		Kind: "Request",

		Proxy: "$provideTooltip",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostStatusBar$ProvideStatusbarTooltip";

			const Raw = Array.isArray(Payload)
				? Payload[0]
				: (Payload?.entryId ?? Payload?.id ?? Payload);

			const EntryId =
				typeof Raw === "string"
					? Raw
					: typeof Raw === "number" && Number.isFinite(Raw)
						? String(Raw)
						: "";

			if (EntryId.length === 0) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					`Cocoon:Reverse:MissingEntryId:${Method}`,
				);
			}

			const StatusBar = ProxyOf(State, "ExtHostStatusBar");

			return StatusBar.$provideTooltip(
				EntryId,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostStatusBar",
	},

	ExtHostCommands$ExecuteContributedCommand: {
		Kind: "Request",

		Proxy: "$executeContributedCommand",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostCommands$ExecuteContributedCommand";

			let IdRaw: any;

			let ArgsRaw: any;

			if (Array.isArray(Payload)) {
				IdRaw = Payload[0];

				ArgsRaw = Payload.length > 1 ? Payload[1] : undefined;
			} else if (Payload && typeof Payload === "object") {
				IdRaw = Payload.id ?? Payload.commandId ?? Payload.command;

				ArgsRaw = Payload.arguments ?? Payload.args;
			}

			if (typeof IdRaw !== "string" || IdRaw.length === 0) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					`Cocoon:Reverse:MissingCommandId:${Method}`,
				);
			}

			let Args: any[];

			if (ArgsRaw === undefined || ArgsRaw === null) {
				Args = [];
			} else if (Array.isArray(ArgsRaw)) {
				Args = ArgsRaw;
			} else {
				Args = [ArgsRaw];
			}

			const Commands = ProxyOf(State, "ExtHostCommands");

			return Commands.$executeContributedCommand(IdRaw, ...Args);
		},

		Shape: "ExtHostCommands",
	},

	ExtHostAuthentication$getSession: {
		Kind: "Request",

		Proxy: "$getSessions",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostAuthentication$getSession";

			const Args = Array.isArray(Payload)
				? Payload
				: [
						Payload?.providerId ?? Payload?.provider,

						Payload?.scopes,

						Payload?.options,
					];

			const ProviderId = Args[0];

			if (typeof ProviderId !== "string" || ProviderId.length === 0) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					`Cocoon:Reverse:MissingProviderId:${Method}`,
				);
			}

			const Scopes = Array.isArray(Args[1]) ? Args[1] : [];

			const Options =
				Args[2] &&
				typeof Args[2] === "object" &&
				!Array.isArray(Args[2])
					? { ...Args[2] }
					: {};

			const Authentication = ProxyOf(
				State,

				"ExtHostAuthentication",
			);

			const Sessions = await Authentication.$getSessions(
				ProviderId,

				Scopes,

				Options,
			);

			return Array.isArray(Sessions) && Sessions.length > 0
				? Sessions[0]
				: null;
		},

		Shape: "ExtHostAuthentication",
	},

	ExtHostAuthentication$getAccounts: {
		Kind: "Request",

		Proxy: "$getSessions",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostAuthentication$getAccounts";

			const ProviderId = Array.isArray(Payload)
				? Payload[0]
				: (Payload?.providerId ?? Payload?.provider ?? Payload);

			if (typeof ProviderId !== "string" || ProviderId.length === 0) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					`Cocoon:Reverse:MissingProviderId:${Method}`,
				);
			}

			const Authentication = ProxyOf(
				State,

				"ExtHostAuthentication",
			);

			const Sessions = await Authentication.$getSessions(
				ProviderId,

				[],

				{},
			);

			const Accounts = new Map<string, any>();

			for (const Session of Array.isArray(Sessions) ? Sessions : []) {
				const Account = Session?.account;

				if (
					Account &&
					typeof Account === "object" &&
					typeof Account.id === "string" &&
					Account.id.length > 0 &&
					!Accounts.has(Account.id)
				) {
					Accounts.set(Account.id, { ...Account });
				}
			}

			return [...Accounts.values()];
		},

		Shape: "ExtHostAuthentication",
	},

	ExtHostDebug$resolveDebugConfiguration: {
		Kind: "Request",

		Proxy: "$resolveDebugConfiguration",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostDebug$resolveDebugConfiguration";

			let HandleRaw: any;

			let FolderRaw: any;

			let Configuration: any;

			if (Array.isArray(Payload)) {
				if (Payload.length >= 3) {
					HandleRaw = Payload[0];

					FolderRaw = Payload[1];

					Configuration = Payload[2];
				}
			} else if (Payload && typeof Payload === "object") {
				HandleRaw = Payload.configProviderHandle ?? Payload.handle;

				FolderRaw = Payload.folderUri ?? Payload.folder;

				Configuration =
					Payload.debugConfiguration ??
					Payload.configuration ??
					Payload.config;
			}

			const Handle = DebugHandleOf(HandleRaw, Method);

			const FolderUri =
				FolderRaw === undefined || FolderRaw === null
					? undefined
					: RequiredUriOf(FolderRaw, Method);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			return Debug.$resolveDebugConfiguration(
				Handle,

				FolderUri,

				Configuration ?? {},

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostDebugService",
	},

	ExtHostDebug$createDebugAdapterDescriptor: {
		Kind: "Request",

		Proxy: "$provideDebugAdapter",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostDebug$createDebugAdapterDescriptor";

			let HandleRaw: any;

			let SessionRaw: any;

			if (Array.isArray(Payload)) {
				if (Payload.length >= 2) {
					HandleRaw = Payload[0];

					SessionRaw = Payload[1];
				}
			} else if (Payload && typeof Payload === "object") {
				HandleRaw = Payload.adapterFactoryHandle ?? Payload.handle;

				SessionRaw = Payload.sessionDto ?? Payload.session;
			}

			const Handle = DebugHandleOf(HandleRaw, Method);

			const Session = DebugSessionDtoOf(SessionRaw, Method);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			return Debug.$provideDebugAdapter(Handle, Session);
		},

		Shape: "ExtHostDebugService",
	},

	// =====================================================================
	// Mountain remote file-system provider bridge (remote-fs-bridge):
	// fs.* -> ExtHostFileSystem.$stat/$readdir/$readFile/$writeFile/
	// $mkdir/$delete/$rename/$copy.
	// =====================================================================

	"fs.stat": {
		Kind: "Request",

		Proxy: "$stat",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "fs.stat";

			const Handle = FsHandleOf(Payload, Method);

			const Resource = FsUriOf(
				Payload,

				["resource", "uri"],

				Method,
			);

			const FileSystem = ProxyOf(State, "ExtHostFileSystem");

			return FileSystem.$stat(Handle, Resource);
		},

		Shape: "ExtHostFileSystem",
	},

	"fs.readdir": {
		Kind: "Request",

		Proxy: "$readdir",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "fs.readdir";

			const Handle = FsHandleOf(Payload, Method);

			const Resource = FsUriOf(
				Payload,

				["resource", "uri"],

				Method,
			);

			const FileSystem = ProxyOf(State, "ExtHostFileSystem");

			return FileSystem.$readdir(Handle, Resource);
		},

		Shape: "ExtHostFileSystem",
	},

	"fs.readFile": {
		Kind: "Request",

		Proxy: "$readFile",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "fs.readFile";

			const Handle = FsHandleOf(Payload, Method);

			const Resource = FsUriOf(
				Payload,

				["resource", "uri"],

				Method,
			);

			const FileSystem = ProxyOf(State, "ExtHostFileSystem");

			const Result = await FileSystem.$readFile(Handle, Resource);

			return EncodeBufferReply(Result);
		},

		Shape: "ExtHostFileSystem",
	},

	"fs.writeFile": {
		Kind: "Request",

		Proxy: "$writeFile",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "fs.writeFile";

			const Handle = FsHandleOf(Payload, Method);

			const Resource = FsUriOf(
				Payload,

				["resource", "uri"],

				Method,
			);

			const Record = Array.isArray(Payload) ? undefined : Payload;

			const RawContent = Record
				? (Record.content ?? Record.data)
				: Array.isArray(Payload)
					? Payload[2]
					: undefined;

			const Bytes = DecodeBase64Bytes(RawContent, Method);

			const Content = await WrapVSBuffer(Bytes);

			const Options = FsOptionsOf(Payload);

			const FileSystem = ProxyOf(State, "ExtHostFileSystem");

			return FileSystem.$writeFile(
				Handle,

				Resource,

				Content,

				Options,
			);
		},

		Shape: "ExtHostFileSystem",
	},

	"fs.mkdir": {
		Kind: "Request",

		Proxy: "$mkdir",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "fs.mkdir";

			const Handle = FsHandleOf(Payload, Method);

			const Resource = FsUriOf(
				Payload,

				["resource", "uri"],

				Method,
			);

			const FileSystem = ProxyOf(State, "ExtHostFileSystem");

			return FileSystem.$mkdir(Handle, Resource);
		},

		Shape: "ExtHostFileSystem",
	},

	"fs.delete": {
		Kind: "Request",

		Proxy: "$delete",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "fs.delete";

			const Handle = FsHandleOf(Payload, Method);

			const Resource = FsUriOf(
				Payload,

				["resource", "uri"],

				Method,
			);

			const Options = FsOptionsOf(Payload);

			const FileSystem = ProxyOf(State, "ExtHostFileSystem");

			return FileSystem.$delete(Handle, Resource, Options);
		},

		Shape: "ExtHostFileSystem",
	},

	"fs.rename": {
		Kind: "Request",

		Proxy: "$rename",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "fs.rename";

			const Handle = FsHandleOf(Payload, Method);

			const OldUri = FsUriOf(
				Payload,

				["oldUri", "source", "from"],

				Method,
			);

			const NewUri = FsUriOf(
				Payload,

				["newUri", "target", "to"],

				Method,
			);

			const Options = FsOptionsOf(Payload);

			const FileSystem = ProxyOf(State, "ExtHostFileSystem");

			return FileSystem.$rename(
				Handle,

				OldUri,

				NewUri,

				Options,
			);
		},

		Shape: "ExtHostFileSystem",
	},

	"fs.copy": {
		Kind: "Request",

		Proxy: "$copy",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "fs.copy";

			const Handle = FsHandleOf(Payload, Method);

			const OldUri = FsUriOf(
				Payload,

				["oldUri", "source", "from"],

				Method,
			);

			const NewUri = FsUriOf(
				Payload,

				["newUri", "target", "to"],

				Method,
			);

			const Options = FsOptionsOf(Payload);

			const FileSystem = ProxyOf(State, "ExtHostFileSystem");

			return FileSystem.$copy(
				Handle,

				OldUri,

				NewUri,

				Options,
			);
		},

		Shape: "ExtHostFileSystem",
	},

	// =====================================================================
	// Remote file-system provider bridge follow-ups (remote-fs-bridge):
	// fs.watch/unwatch/open/close/read/write and fs.acceptProviderInfos ->
	// ExtHostFileSystem / ExtHostFileSystemInfo.
	// =====================================================================

	"fs.watch": {
		Kind: "Request",

		Proxy: "$watch",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "fs.watch";

			const Handle = FsHandleOf(Payload, Method);

			const Session = FsSessionOf(Payload, Method);

			const Resource = FsUriOf(
				Payload,

				["resource", "uri"],

				Method,
			);

			const Options = FsOptionsOf(Payload);

			const FileSystem = ProxyOf(State, "ExtHostFileSystem");

			return FileSystem.$watch(
				Handle,

				Session,

				Resource,

				Options,
			);
		},

		Shape: "ExtHostFileSystem",
	},

	"fs.unwatch": {
		Kind: "Request",

		Proxy: "$unwatch",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "fs.unwatch";

			const Handle = FsHandleOf(Payload, Method);

			const Session = FsSessionOf(Payload, Method);

			const FileSystem = ProxyOf(State, "ExtHostFileSystem");

			return FileSystem.$unwatch(Handle, Session);
		},

		Shape: "ExtHostFileSystem",
	},

	"fs.open": {
		Kind: "Request",

		Proxy: "$open",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "fs.open";

			const Handle = FsHandleOf(Payload, Method);

			const Resource = FsUriOf(
				Payload,

				["resource", "uri"],

				Method,
			);

			const Options = FsOptionsOf(Payload);

			const FileSystem = ProxyOf(State, "ExtHostFileSystem");

			return FileSystem.$open(Handle, Resource, Options);
		},

		Shape: "ExtHostFileSystem",
	},

	"fs.close": {
		Kind: "Request",

		Proxy: "$close",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "fs.close";

			const Handle = FsHandleOf(Payload, Method);

			const Fd = FsFdOf(Payload, Method);

			const FileSystem = ProxyOf(State, "ExtHostFileSystem");

			return FileSystem.$close(Handle, Fd);
		},

		Shape: "ExtHostFileSystem",
	},

	"fs.read": {
		Kind: "Request",

		Proxy: "$read",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "fs.read";

			const Handle = FsHandleOf(Payload, Method);

			const Fd = FsFdOf(Payload, Method);

			const Position = FsNumberFieldOf(
				Payload,

				["pos", "position", "offset"],

				Method,

				false,
			);

			const Length = FsNumberFieldOf(
				Payload,

				["length", "size", "count"],

				Method,

				true,
			);

			const FileSystem = ProxyOf(State, "ExtHostFileSystem");

			const Result = await FileSystem.$read(
				Handle,

				Fd,

				Position,

				Length,
			);

			return EncodeBufferReply(Result);
		},

		Shape: "ExtHostFileSystem",
	},

	"fs.write": {
		Kind: "Request",

		Proxy: "$write",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "fs.write";

			const Handle = FsHandleOf(Payload, Method);

			const Fd = FsFdOf(Payload, Method);

			const Position = FsNumberFieldOf(
				Payload,

				["pos", "position", "offset"],

				Method,

				false,
			);

			const Record = FsRecordOf(Payload);

			const RawData = Record.data ?? Record.content ?? Record.buffer;

			const Bytes = DecodeBase64Bytes(RawData, Method);

			const Data = await WrapVSBuffer(Bytes);

			const FileSystem = ProxyOf(State, "ExtHostFileSystem");

			return FileSystem.$write(Handle, Fd, Position, Data);
		},

		Shape: "ExtHostFileSystem",
	},

	"fs.acceptProviderInfos": {
		Kind: "Request",

		Proxy: "$acceptProviderInfos",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "fs.acceptProviderInfos";

			const Record = FsRecordOf(Payload);

			const Uri = RequiredUriOf(
				Record.uri ?? Record.resource ?? Record,

				Method,
			);

			const Capabilities = Object.prototype.hasOwnProperty.call(
				Record,

				"capabilities",
			)
				? Record.capabilities
				: null;

			const FileSystemInfo = ProxyOf(
				State,

				"ExtHostFileSystemInfo",
			);

			return FileSystemInfo.$acceptProviderInfos(
				Uri,

				Capabilities,
			);
		},

		Shape: "ExtHostFileSystemInfo",
	},

	// =====================================================================
	// Legacy Mountain request shims mapped to vanilla ExtHostContext proxies
	// (reverse-legacy-mapping): test runs, debug adapter session/DAP frames,
	// tree item resolution and restored webview panels.
	// =====================================================================

	ExtHostTesting$runTests: {
		Kind: "Request",

		Proxy: "$runControllerTests",

		Run: async (Payload: any, State: ReverseState) =>
			RunControllerTestsOf(
				State,

				Payload,

				"ExtHostTesting$runTests",
			),

		Shape: "ExtHostTesting",
	},

	ExtHostTesting$runControllerTests: {
		Kind: "Request",

		Proxy: "$runControllerTests",

		Run: async (Payload: any, State: ReverseState) =>
			RunControllerTestsOf(
				State,

				Payload,

				"ExtHostTesting$runControllerTests",
			),

		Shape: "ExtHostTesting",
	},

	ExtHostDebug$startDASession: {
		Kind: "Request",

		Proxy: "$startDASession",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostDebug$startDASession";

			let HandleRaw: any;

			let SessionRaw: any;

			if (Array.isArray(Payload)) {
				HandleRaw = Payload[0];

				SessionRaw = Payload[1];
			} else if (Payload && typeof Payload === "object") {
				HandleRaw = Payload.debugAdapterHandle ?? Payload.handle;

				SessionRaw = Payload.sessionDto ?? Payload.session;
			}

			const Handle = DebugHandleOf(HandleRaw, Method);

			const Session = DebugSessionDtoOf(SessionRaw, Method);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			return Debug.$startDASession(Handle, Session);
		},

		Shape: "ExtHostDebugService",
	},

	ExtHostDebug$stopDASession: {
		Kind: "Request",

		Proxy: "$stopDASession",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostDebug$stopDASession";

			const HandleRaw = Array.isArray(Payload)
				? Payload[0]
				: (Payload?.debugAdapterHandle ?? Payload?.handle ?? Payload);

			const Handle = DebugHandleOf(HandleRaw, Method);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			return Debug.$stopDASession(Handle);
		},

		Shape: "ExtHostDebugService",
	},

	ExtHostDebug$sendDAPRequest: {
		Kind: "Request",

		Proxy: "$sendDAMessage",

		Run: async (Payload: any, State: ReverseState) => {
			const { Handle, Message } = DebugAdapterMessageOf(
				Payload,

				"ExtHostDebug$sendDAPRequest",
			);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			await Debug.$sendDAMessage(Handle, Message);

			return undefined;
		},

		Shape: "ExtHostDebugService",
	},

	ExtHostTreeView$getTreeItem: {
		Kind: "Request",

		Proxy: "$resolve",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostTreeView$getTreeItem";

			const ViewIdRaw = Array.isArray(Payload)
				? Payload[0]
				: (Payload?.viewId ??
					Payload?.view_identifier ??
					Payload?.viewID);

			if (
				(typeof ViewIdRaw !== "string" &&
					typeof ViewIdRaw !== "number") ||
				String(ViewIdRaw).length === 0
			) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					`Cocoon:Reverse:MissingViewId:${Method}`,
				);
			}

			const Handle = TreeItemHandleOf(Payload);

			if (!Handle) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					`Cocoon:Reverse:MissingTreeItemHandle:${Method}`,
				);
			}

			const TreeViews = ProxyOf(State, "ExtHostTreeViews");

			const Result = await TreeViews.$resolve(
				String(ViewIdRaw),

				Handle,

				CancellationTokenStub,
			);

			return TreeItemOf(Result);
		},

		Shape: "ExtHostTreeViews",
	},

	ExtHostWebviewPanels$deserializeWebviewPanel: {
		Kind: "Request",

		Proxy: "$deserializeWebviewPanel",

		Run: async (Payload: any, State: ReverseState) => {
			const { Handle, InitData, Position, ViewType } =
				DeserializeWebviewPanelOf(
					Payload,

					"ExtHostWebviewPanels$deserializeWebviewPanel",
				);

			const Panels = ProxyOf(State, "ExtHostWebviewPanels");

			const Result = await Panels.$deserializeWebviewPanel(
				Handle,

				ViewType,

				InitData,

				Position,
			);

			NoteWebviewResolved(State, {
				Handle,

				Kind: "panel",

				Position,

				Title: InitData?.title ?? "",

				ViewType,
			});

			return Result;
		},

		Shape: "ExtHostWebviewPanels",
	},

	// Vanilla workbench-originated alias for the Mountain legacy route above.
	ExtHostDocumentContentProviders$provideTextDocumentContent: {
		Kind: "Request",

		Proxy: "$provideTextDocumentContent",

		Run: (Payload: any, State: ReverseState) =>
			ReverseRequests["$provideTextDocumentContent"]!.Run(Payload, State),

		Shape: "ExtHostDocumentContentProviders",
	},

	// =====================================================================
	// Vanilla ExtHostDebugService request names (debug flow).
	// `ExtHostDebugService$*` are the vanilla proxy names; Mountain's legacy
	// `ExtHostDebug$*` names above stay as aliases.
	// =====================================================================

	ExtHostDebugService$resolveDebugConfiguration: {
		Kind: "Request",

		Proxy: "$resolveDebugConfiguration",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostDebugService$resolveDebugConfiguration";

			const { Handle, FolderUri, Configuration } =
				DebugResolveArgumentsOf(
					Payload,

					Method,
				);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			return Debug.$resolveDebugConfiguration(
				Handle,

				FolderUri,

				Configuration,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostDebugService",
	},

	ExtHostDebugService$resolveDebugConfigurationWithSubstitutedVariables: {
		Kind: "Request",

		Proxy: "$resolveDebugConfigurationWithSubstitutedVariables",

		Run: async (Payload: any, State: ReverseState) => {
			const Method =
				"ExtHostDebugService$resolveDebugConfigurationWithSubstitutedVariables";

			const { Handle, FolderUri, Configuration } =
				DebugResolveArgumentsOf(
					Payload,

					Method,
				);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			return Debug.$resolveDebugConfigurationWithSubstitutedVariables(
				Handle,

				FolderUri,

				Configuration,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostDebugService",
	},

	ExtHostDebug$resolveDebugConfigurationWithSubstitutedVariables: {
		Kind: "Request",

		Proxy: "$resolveDebugConfigurationWithSubstitutedVariables",

		Run: async (Payload: any, State: ReverseState) => {
			const Method =
				"ExtHostDebug$resolveDebugConfigurationWithSubstitutedVariables";

			const { Handle, FolderUri, Configuration } =
				DebugResolveArgumentsOf(
					Payload,

					Method,
				);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			return Debug.$resolveDebugConfigurationWithSubstitutedVariables(
				Handle,

				FolderUri,

				Configuration,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostDebugService",
	},

	ExtHostDebugService$provideDebugConfigurations: {
		Kind: "Request",

		Proxy: "$provideDebugConfigurations",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostDebugService$provideDebugConfigurations";

			const { Handle, FolderUri } = DebugConfigurationsArgumentsOf(
				Payload,

				Method,
			);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			return Debug.$provideDebugConfigurations(
				Handle,

				FolderUri,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostDebugService",
	},

	ExtHostDebug$provideDebugConfigurations: {
		Kind: "Request",

		Proxy: "$provideDebugConfigurations",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostDebug$provideDebugConfigurations";

			const { Handle, FolderUri } = DebugConfigurationsArgumentsOf(
				Payload,

				Method,
			);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			return Debug.$provideDebugConfigurations(
				Handle,

				FolderUri,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostDebugService",
	},

	ExtHostDebugService$provideDebugAdapter: {
		Kind: "Request",

		Proxy: "$provideDebugAdapter",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostDebugService$provideDebugAdapter";

			const { Handle, Session } = DebugSessionArgumentsOf(
				Payload,

				Method,
			);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			return Debug.$provideDebugAdapter(Handle, Session);
		},

		Shape: "ExtHostDebugService",
	},

	ExtHostDebugService$startDASession: {
		Kind: "Request",

		Proxy: "$startDASession",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostDebugService$startDASession";

			const { Handle, Session } = DebugSessionArgumentsOf(
				Payload,

				Method,
			);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			return Debug.$startDASession(Handle, Session);
		},

		Shape: "ExtHostDebugService",
	},

	ExtHostDebugService$stopDASession: {
		Kind: "Request",

		Proxy: "$stopDASession",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostDebugService$stopDASession";

			const Handle = DebugStopHandleOf(Payload, Method);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			return Debug.$stopDASession(Handle);
		},

		Shape: "ExtHostDebugService",
	},

	ExtHostDebugService$sendDAMessage: {
		Kind: "Request",

		Proxy: "$sendDAMessage",

		Run: async (Payload: any, State: ReverseState) => {
			const { Handle, Message } = DebugAdapterMessageOf(
				Payload,

				"ExtHostDebugService$sendDAMessage",
			);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			await Debug.$sendDAMessage(Handle, Message);

			return undefined;
		},

		Shape: "ExtHostDebugService",
	},

	// Void ext-host debug methods may also be sent as `cocoon:request` by the
	// workbench; accept them under the vanilla name in this table too.
	ExtHostDebugService$acceptDebugSessionStarted: {
		Kind: "Request",

		Proxy: "$acceptDebugSessionStarted",

		Run: async (Payload: any, State: ReverseState) => {
			const Session = DebugSessionDtoOf(
				Payload,

				"ExtHostDebugService$acceptDebugSessionStarted",
			);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			await Debug.$acceptDebugSessionStarted(Session);

			return undefined;
		},

		Shape: "ExtHostDebugService",
	},

	ExtHostDebugService$acceptDebugSessionTerminated: {
		Kind: "Request",

		Proxy: "$acceptDebugSessionTerminated",

		Run: async (Payload: any, State: ReverseState) => {
			const Session = DebugSessionDtoOf(
				Payload,

				"ExtHostDebugService$acceptDebugSessionTerminated",
			);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			await Debug.$acceptDebugSessionTerminated(Session);

			return undefined;
		},

		Shape: "ExtHostDebugService",
	},

	ExtHostDebugService$acceptStackFrameFocus: {
		Kind: "Request",

		Proxy: "$acceptStackFrameFocus",

		Run: async (Payload: any, State: ReverseState) => {
			const Focus = FocusDtoOf(
				Payload,

				"ExtHostDebugService$acceptStackFrameFocus",
			);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			await Debug.$acceptStackFrameFocus(Focus);

			return undefined;
		},

		Shape: "ExtHostDebugService",
	},

	ExtHostDebugService$substituteVariables: {
		Kind: "Request",

		Proxy: "$substituteVariables",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostDebugService$substituteVariables";

			const { FolderUri, Configuration } = DebugSubstituteArgumentsOf(
				Payload,

				Method,
			);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			return Debug.$substituteVariables(FolderUri, Configuration);
		},

		Shape: "ExtHostDebugService",
	},

	ExtHostDebug$substituteVariables: {
		Kind: "Request",

		Proxy: "$substituteVariables",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostDebug$substituteVariables";

			const { FolderUri, Configuration } = DebugSubstituteArgumentsOf(
				Payload,

				Method,
			);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			return Debug.$substituteVariables(FolderUri, Configuration);
		},

		Shape: "ExtHostDebugService",
	},

	...LanguageFeatureRequests(),

	...TerminalRequests(),

	...SearchRequests(),
};

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,

	TaskFlowRequestRoutes(),
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,

	ScmHistoryRoutes,
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,

	CustomEditorRequestRoutes(),
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,

	ProviderRequestRoutes,
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,

	WillFileOperationRequestRoutes,
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,

	ExtHostCallbackRequestRoutes,
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,

	LanguageFeatureLifecycleRequestRoutes,
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,

	TrustMcpRequestRoutes,
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,

	LanguageModelNotebookRequestRoutes,
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,

	AuthMcpRequestRoutes,
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,

	TestingRequestRoutes,
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,

	LowFrequencyCallbackRequestRoutes,
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,

	ScmRequestRoutes,
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,

	CommentsLfAuthCommentRequestRoutes,
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,

	CommentsLfAuthAuthRequestRoutes,
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,

	CommentsLfAuthNotebookRequestRoutes,
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,

	WorkbenchCallbackRequestRoutes,
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,

	UriOpenerRequestRoutes,
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,

	{ $activate: ActivateRoute },
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,

	StartSearchRequestRoutes,
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,

	NotebookSerializerRequestRoutes,
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,

	TestRunnerRequestRoutes,
);

Object.assign(
	ReverseRequests as unknown as Record<string, ReverseRoute>,

	SemanticTokenRoutes,
);

export default ReverseRequests;
