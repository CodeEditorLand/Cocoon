/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications.ts: ReverseNotifications.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications
 */

import { GrpcError, GrpcStatus } from "../../../Server.js";

import { NormalizeUri } from "../../../InitData.js";

import BuildEditorFlowRoutes from "../../../EditorFlow/Editor/Route/BuildEditorFlowRoutes.js";

import CommentsLfAuthCommentNotificationRoutes from "../../Comments/Comment/Route/CommentsLfAuthCommentNotificationRoutes.js";

import ApplyAcceptedConfiguration from "../../Configuration/Function/ApplyAcceptedConfiguration.js";

import ApplyInitializedConfiguration from "../../Configuration/Function/ApplyInitializedConfiguration.js";

import ConfigurationChangePayloadOf from "../../Configuration/Function/ConfigurationChangePayloadOf.js";

import ConfigurationDataPayloadOf from "../../Configuration/Function/ConfigurationDataPayloadOf.js";

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import CallRoute from "../../Core/Dispatch/Function/CallRoute.js";

import PanelPosition from "../../Core/Dispatch/Function/PanelPosition.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

import FocusDtoOf from "../../Core/Identity/Function/FocusDtoOf.js";

import HandleOf from "../../Core/Identity/Function/HandleOf.js";

import HasViewId from "../../Core/Identity/Function/HasViewId.js";

import OperationUuidOf from "../../Core/Identity/Function/OperationUuidOf.js";

import ProgressHandleOf from "../../Core/Identity/Function/ProgressHandleOf.js";

import SessionIdOf from "../../Core/Identity/Function/SessionIdOf.js";

import StringListOf from "../../Core/Identity/Function/StringListOf.js";

import TreeViewIdOf from "../../Core/Identity/Function/TreeViewIdOf.js";

import UnwrapValue from "../../Core/Identity/Function/UnwrapValue.js";

import CancellationTokenStub from "../../Core/Value/CancellationTokenStub.js";

import CustomEditorResolveOf from "../../CustomEditor/Function/CustomEditorResolveOf.js";

import CustomEditorNotificationRoutes from "../../CustomEditor/Route/CustomEditorNotificationRoutes.js";

import ApplyBreakpointDelta from "../../Debug/Breakpoint/Function/ApplyBreakpointDelta.js";

import DebugAdapterMessageOf from "../../Debug/Function/DebugAdapterMessageOf.js";

import DebugSessionDtoOf from "../../Debug/Function/DebugSessionDtoOf.js";

import DebugRenameNotificationRoutes from "../../Debug/Route/DebugRenameNotificationRoutes.js";

import DebugSessionActivityRoutes from "../../Debug/Route/DebugSessionActivityRoutes.js";

import DiagnosticsMarkerDataOf from "../../Diagnostics/Function/DiagnosticsMarkerDataOf.js";

import FileTargetsOf from "../../Documents/FileOperation/Function/FileTargetsOf.js";

import RenamedFilesOf from "../../Documents/FileOperation/Function/RenamedFilesOf.js";

import AddedDocumentOf from "../../Documents/Function/AddedDocumentOf.js";

import ApplyDocumentChanges from "../../Documents/Function/ApplyDocumentChanges.js";

import DocumentKeyOf from "../../Documents/Function/DocumentKeyOf.js";

import DocumentUriOf from "../../Documents/Function/DocumentUriOf.js";

import ModelChangedOf from "../../Documents/Function/ModelChangedOf.js";

import DocumentMetadataRoutes from "../../Documents/Metadata/Function/DocumentMetadataRoutes.js";

import EditorEventRecordOf from "../../Editor/Function/EditorEventRecordOf.js";

import EditorEventUriOf from "../../Editor/Function/EditorEventUriOf.js";

import EditorPositionOf from "../../Editor/Function/EditorPositionOf.js";

import EnsureEditorForUri from "../../Editor/Function/EnsureEditorForUri.js";

import SyncVisibleEditors from "../../Editor/Function/SyncVisibleEditors.js";

import TabGroupsOf from "../../Editor/Function/TabGroupsOf.js";

import VisibleEditorUrisOf from "../../Editor/Function/VisibleEditorUrisOf.js";

import DiffLineChangeOf from "../../Editor/Normalize/Function/DiffLineChangeOf.js";

import EditorOptionsDtoOf from "../../Editor/Normalize/Function/EditorOptionsDtoOf.js";

import RangeDtosOf from "../../Editor/Normalize/Function/RangeDtosOf.js";

import SelectionDtosOf from "../../Editor/Normalize/Function/SelectionDtosOf.js";

import FileWatcherEventsOf from "../../FileSystem/Event/Function/FileWatcherEventsOf.js";

import InsetNotificationRoutes from "../../Inset/Route/InsetNotificationRoutes.js";

import LanguageFeatureLifecycleNotificationRoutes from "../../Language/Route/LanguageFeatureLifecycleNotificationRoutes.js";

import LanguageSecretNotificationRoutes from "../../Language/Route/LanguageSecretNotificationRoutes.js";

import LanguageModelNotificationRoutes from "../../LanguageModel/Route/LanguageModelNotificationRoutes.js";

import LowFrequencyCallbackNotificationRoutes from "../../LowFrequency/Route/LowFrequencyCallbackNotificationRoutes.js";

import AuthMcpNotificationRoutes from "../../Mcp/Auth/Route/AuthMcpNotificationRoutes.js";

import TrustMcpNotificationRoutes from "../../Mcp/Trust/Route/TrustMcpNotificationRoutes.js";

import LanguageModelNotebookNotificationRoutes from "../../Notebook/LanguageModel/Route/LanguageModelNotebookNotificationRoutes.js";

import NotebookDocumentChangeRoute from "../../Notebook/Route/NotebookDocumentChangeRoute.js";

import NotebookModelChangeRoute from "../../Notebook/Route/NotebookModelChangeRoute.js";

import NotebookSerializerNotificationRoutes from "../../Notebook/Route/NotebookSerializerNotificationRoutes.js";

import PowerNotificationRoutes from "../../Power/Route/PowerNotificationRoutes.js";

import ProviderNotificationRoutes from "../../Provider/Route/ProviderNotificationRoutes.js";

import QuickInputCheckedOf from "../../QuickInput/Function/QuickInputCheckedOf.js";

import QuickInputHandleOf from "../../QuickInput/Function/QuickInputHandleOf.js";

import QuickInputHandlesOf from "../../QuickInput/Function/QuickInputHandlesOf.js";

import QuickInputItemHandleOf from "../../QuickInput/Function/QuickInputItemHandleOf.js";

import QuickInputSessionOf from "../../QuickInput/Function/QuickInputSessionOf.js";

import QuickInputValueOf from "../../QuickInput/Function/QuickInputValueOf.js";

import ScmNotificationRoutes from "../../SCM/Route/ScmNotificationRoutes.js";

import EmbeddingNotificationRoutes from "../../Search/Route/EmbeddingNotificationRoutes.js";

import TaskFlowNotificationRoutes from "../../TaskFlow/Route/TaskFlowNotificationRoutes.js";

import TerminalIdOf from "../../Terminal/Arguments/Function/TerminalIdOf.js";

import TerminalOpenedOf from "../../Terminal/Arguments/Function/TerminalOpenedOf.js";

import TerminalRecordOf from "../../Terminal/Arguments/Function/TerminalRecordOf.js";

import TerminalNotifications from "../../Terminal/Route/TerminalNotifications.js";

import NoteTerminalClosed from "../../Terminal/State/Function/NoteTerminalClosed.js";

import NoteTerminalOpened from "../../Terminal/State/Function/NoteTerminalOpened.js";

import TestingNotificationRoutes from "../../Testing/Route/TestingNotificationRoutes.js";

import DeliverWebviewMessage from "../../Webview/Function/DeliverWebviewMessage.js";

import NoteWebviewDisposed from "../../Webview/Function/NoteWebviewDisposed.js";

import NoteWebviewViewState from "../../Webview/Function/NoteWebviewViewState.js";

import WindowStateNotificationRoutes from "../../Window/Route/WindowStateNotificationRoutes.js";

import ExtHostCallbackNotificationRoutes from "../../Workbench/ExtHostCallback/Route/ExtHostCallbackNotificationRoutes.js";

import WorkbenchCallbackNotificationRoutes from "../../Workbench/Route/WorkbenchCallbackNotificationRoutes.js";

import WorkspaceDataOf from "../../Workspace/Function/WorkspaceDataOf.js";

import RequestExtensionHostTermination from "../../Workspace/Lifecycle/Function/RequestExtensionHostTermination.js";

import TerminateExtensionHost from "../../Workspace/Lifecycle/Function/TerminateExtensionHost.js";

import WorkspaceAcceptanceRoutes from "../../Workspace/Route/WorkspaceAcceptanceRoutes.js";

import WorkspaceMode from "../../Workspace/Value/WorkspaceMode.js";

import "../../Workbench/State/WorkbenchCallbackAliases.js";

/** Reverse notification table keyed by Mountain method name. */

const ReverseNotifications: Readonly<Record<string, ReverseRoute>> = {
	$deltaWorkSpaceFolders: {
		Kind: "Notification",

		Proxy: "$acceptWorkspaceData",

		Run: async (Payload: any, State: ReverseState) => {
			const Workspace = WorkspaceDataOf(Payload, State);

			State.Workspace = Workspace;

			State.WorkspaceSeeded = true;

			const ExtHostWorkspace = ProxyOf(State, "ExtHostWorkspace");

			await ExtHostWorkspace.$acceptWorkspaceData(
				Workspace,

				WorkspaceMode,
			);

			return undefined;
		},

		Shape: "ExtHostWorkspace",
	},

	"configuration.change": {
		Kind: "Notification",

		Proxy: "$acceptConfigurationChanged",

		Run: async (Payload: any, State: ReverseState) => {
			const Data = ConfigurationDataPayloadOf(Payload);

			if (!Data) {
				// Legacy keys-only sender: the provider write already sent the
				// full `configuration.changed`, so acknowledge without a
				// second accept/event.
				return undefined;
			}

			await ApplyAcceptedConfiguration(
				State,

				Data,

				ConfigurationChangePayloadOf(Payload),
			);

			return undefined;
		},

		Shape: "ExtHostConfiguration",
	},

	"configuration.changed": {
		Kind: "Notification",

		Proxy: "$acceptConfigurationChanged",

		Run: async (Payload: any, State: ReverseState) => {
			const Data =
				ConfigurationDataPayloadOf(Payload) ?? State.Configuration;

			if (!Data) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					"Cocoon:Reverse:MissingConfiguration:configuration.changed",
				);
			}

			await ApplyAcceptedConfiguration(
				State,

				Data,

				ConfigurationChangePayloadOf(Payload),
			);

			return undefined;
		},

		Shape: "ExtHostConfiguration",
	},

	// =====================================================================
	// Configuration aliases: vanilla workbench ExtHostConfiguration
	// notification names. Mountain's legacy `configuration.changed` /
	// `configuration.change` routes remain above; these accept the vanilla
	// `$acceptConfigurationChanged` / `$initializeConfiguration` spellings and
	// share the same duplicate-suppressing state machine.
	// =====================================================================

	$acceptConfigurationChanged: {
		Kind: "Notification",

		Proxy: "$acceptConfigurationChanged",

		Run: async (Payload: any, State: ReverseState) => {
			const Data =
				ConfigurationDataPayloadOf(Payload) ?? State.Configuration;

			if (!Data) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					"Cocoon:Reverse:MissingConfiguration:$acceptConfigurationChanged",
				);
			}

			await ApplyAcceptedConfiguration(
				State,

				Data,

				ConfigurationChangePayloadOf(Payload),
			);

			return undefined;
		},

		Shape: "ExtHostConfiguration",
	},

	$initializeConfiguration: {
		Kind: "Notification",

		Proxy: "$initializeConfiguration",

		Run: async (Payload: any, State: ReverseState) => {
			const Data =
				ConfigurationDataPayloadOf(Payload) ?? State.Configuration;

			if (!Data) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					"Cocoon:Reverse:MissingConfiguration:$initializeConfiguration",
				);
			}

			await ApplyInitializedConfiguration(State, Data);

			return undefined;
		},

		Shape: "ExtHostConfiguration",
	},

	"progress.cancel": CallRoute(
		"Notification",

		"ExtHostProgress",

		"$acceptProgressCanceled",

		(Payload: any) => [ProgressHandleOf(Payload, "progress.cancel")],
	),

	"webview.dispose": {
		Kind: "Notification",

		Proxy: (Payload: any) =>
			HasViewId(Payload)
				? "$disposeWebviewView"
				: "$onDidDisposeWebviewPanel",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "webview.dispose";

			const Handle = HandleOf(Payload, Method);

			const Key = String(Handle);

			NoteWebviewDisposed(State, Handle, HasViewId(Payload));

			if (HasViewId(Payload)) {
				if (!State.ResolvedViews.has(Key)) {
					State.PendingDispose.add(Key);

					State.PendingVisibility.delete(Key);

					return undefined;
				}

				const Views = ProxyOf(State, "ExtHostWebviewViews");

				await Views.$disposeWebviewView(Handle);

				State.ResolvedViews.delete(Key);

				State.PendingVisibility.delete(Key);

				State.PendingDispose.delete(Key);

				return undefined;
			}

			const Panels = ProxyOf(State, "ExtHostWebviewPanels");

			await Panels.$onDidDisposeWebviewPanel(Handle);

			return undefined;
		},

		Shape: (Payload: any) =>
			HasViewId(Payload) ? "ExtHostWebviewViews" : "ExtHostWebviewPanels",
	},

	"webview.message": {
		Kind: "Notification",

		Proxy: "$onMessage",

		Run: (Payload: any, State: ReverseState) =>
			DeliverWebviewMessage(Payload, State, "webview.message"),

		Shape: "ExtHostWebviews",
	},

	"webview.viewState": {
		Kind: "Notification",

		Proxy: (Payload: any) =>
			HasViewId(Payload)
				? "$onDidChangeWebviewViewVisibility"
				: "$onDidChangeWebviewPanelViewStates",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = HandleOf(Payload, "webview.viewState");

			const Visible = Boolean(Payload?.visible);

			NoteWebviewViewState(State, Handle, {
				Active: Boolean(Payload?.active),

				Kind: HasViewId(Payload) ? "view" : "panel",

				Position: PanelPosition(Payload),

				ViewId: HasViewId(Payload)
					? String(Payload?.viewId ?? Payload?.viewType ?? "")
					: undefined,

				Visible,
			});

			if (HasViewId(Payload)) {
				const Key = String(Handle);

				if (!State.ResolvedViews.has(Key)) {
					State.PendingVisibility.set(Key, Visible);

					return undefined;
				}

				const Views = ProxyOf(State, "ExtHostWebviewViews");

				await Views.$onDidChangeWebviewViewVisibility(Handle, Visible);

				return undefined;
			}

			const Panels = ProxyOf(State, "ExtHostWebviewPanels");

			await Panels.$onDidChangeWebviewPanelViewStates({
				[String(Handle)]: {
					active: Boolean(Payload?.active),

					position: PanelPosition(Payload),

					visible: Visible,
				},
			});

			return undefined;
		},

		Shape: (Payload: any) =>
			HasViewId(Payload) ? "ExtHostWebviewViews" : "ExtHostWebviewPanels",
	},

	"tree.releaseDragOperation": CallRoute(
		"Notification",

		"ExtHostTreeViews",

		"$releaseDragOperation",

		(Payload: any) => [
			OperationUuidOf(Payload, "tree.releaseDragOperation"),
		],
	),

	ExtHostCustomEditors$resolveCustomEditor: {
		Kind: "Notification",

		Proxy: "$resolveCustomEditor",

		Run: async (Payload: any, State: ReverseState) => {
			const { Handle, InitData, Position, Resource, ViewType } =
				CustomEditorResolveOf(
					Payload,

					"ExtHostCustomEditors$resolveCustomEditor",
				);

			const CustomEditors = ProxyOf(State, "ExtHostCustomEditors");

			await CustomEditors.$resolveCustomEditor(
				Resource,

				Handle,

				ViewType,

				InitData,

				Position,

				CancellationTokenStub,
			);

			return undefined;
		},

		Shape: "ExtHostCustomEditors",
	},

	"quickInput.onDidAccept": CallRoute(
		"Notification",

		"ExtHostQuickOpen",

		"$onDidAccept",

		(Payload: any, State: ReverseState) => {
			const SessionId = SessionIdOf(Payload, "quickInput.onDidAccept");

			QuickInputSessionOf(State, SessionId).Hidden = true;

			QuickInputSessionOf(State, SessionId).Visible = false;

			return [SessionId];
		},
	),

	"quickInput.onDidChangeValue": CallRoute(
		"Notification",

		"ExtHostQuickOpen",

		"$onDidChangeValue",

		(Payload: any, State: ReverseState) => {
			const SessionId = SessionIdOf(
				Payload,

				"quickInput.onDidChangeValue",
			);

			const Value = QuickInputValueOf(Payload);

			QuickInputSessionOf(State, SessionId).Value = Value;

			return [SessionId, Value];
		},
	),

	"quickInput.onDidHide": CallRoute(
		"Notification",

		"ExtHostQuickOpen",

		"$onDidHide",

		(Payload: any, State: ReverseState) => {
			const SessionId = SessionIdOf(Payload, "quickInput.onDidHide");

			QuickInputSessionOf(State, SessionId).Hidden = true;

			QuickInputSessionOf(State, SessionId).Visible = false;

			return [SessionId];
		},
	),

	"quickInput.onDidTriggerButton": CallRoute(
		"Notification",

		"ExtHostQuickOpen",

		"$onDidTriggerButton",

		(Payload: any) => [
			SessionIdOf(Payload, "quickInput.onDidTriggerButton"),

			QuickInputHandleOf(Payload, "quickInput.onDidTriggerButton"),

			QuickInputCheckedOf(Payload),
		],
	),

	"quickInput.onDidChangeActive": CallRoute(
		"Notification",

		"ExtHostQuickOpen",

		"$onDidChangeActive",

		(Payload: any, State: ReverseState) => {
			const SessionId = SessionIdOf(
				Payload,

				"quickInput.onDidChangeActive",
			);

			const Handles = QuickInputHandlesOf(Payload);

			QuickInputSessionOf(State, SessionId).ActiveHandles = Handles;

			return [SessionId, Handles];
		},
	),

	"quickInput.onDidChangeSelection": CallRoute(
		"Notification",

		"ExtHostQuickOpen",

		"$onDidChangeSelection",

		(Payload: any, State: ReverseState) => {
			const SessionId = SessionIdOf(
				Payload,

				"quickInput.onDidChangeSelection",
			);

			const Handles = QuickInputHandlesOf(Payload);

			QuickInputSessionOf(State, SessionId).SelectedHandles = Handles;

			return [SessionId, Handles];
		},
	),

	"quickInput.onDidTriggerItemButton": CallRoute(
		"Notification",

		"ExtHostQuickOpen",

		"$onDidTriggerItemButton",

		(Payload: any) => [
			SessionIdOf(Payload, "quickInput.onDidTriggerItemButton"),

			QuickInputItemHandleOf(
				Payload,

				"quickInput.onDidTriggerItemButton",
			),

			QuickInputHandleOf(Payload, "quickInput.onDidTriggerItemButton"),

			QuickInputCheckedOf(Payload),
		],
	),

	"quickInput.onItemSelected": CallRoute(
		"Notification",

		"ExtHostQuickOpen",

		"$onItemSelected",

		(Payload: any) => [
			QuickInputHandleOf(Payload, "quickInput.onItemSelected"),
		],
	),

	// =====================================================================
	// Mountain model / file / document / terminal / task / debug / auth
	// reverse notifications (non-language-feature families).
	// =====================================================================

	$acceptModelAdded: {
		Kind: "Notification",

		Proxy: "$acceptDocumentsAndEditorsDelta",

		Run: async (Payload: any, State: ReverseState) => {
			const Document = AddedDocumentOf(
				Payload,

				"$acceptModelAdded",
			);

			State.Documents.set(DocumentKeyOf(Document.uri), [
				...Document.lines,
			]);

			const DocumentsAndEditors = ProxyOf(
				State,

				"ExtHostDocumentsAndEditors",
			);

			await DocumentsAndEditors.$acceptDocumentsAndEditorsDelta({
				addedDocuments: [Document],
			});

			return undefined;
		},

		Shape: "ExtHostDocumentsAndEditors",
	},

	$acceptModelChanged: {
		Kind: "Notification",

		Proxy: "$acceptModelChanged",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$acceptModelChanged";

			const { Event, Uri } = ModelChangedOf(Payload, Method);

			const Key = DocumentKeyOf(Uri);

			const Previous = State.Documents.get(Key) ?? [];

			let Changes: any[] = Array.isArray(Event.changes)
				? Event.changes
				: [];

			if (typeof Event.content === "string" && Changes.length === 0) {
				const LastLine =
					Previous.length > 0
						? (Previous[Previous.length - 1] ?? "")
						: "";

				Changes = [
					{
						range: {
							endColumn: LastLine.length + 1,

							endLineNumber: Math.max(1, Previous.length),

							startColumn: 1,

							startLineNumber: 1,
						},

						rangeLength: 0,

						rangeOffset: 0,

						text: Event.content,
					},
				];
			}

			const Events = { ...Event, changes: Changes };

			const IsDirty =
				typeof Event.isDirty === "boolean"
					? Event.isDirty
					: typeof Payload?.isDirty === "boolean"
						? Payload.isDirty
						: false;

			State.Documents.set(
				Key,

				ApplyDocumentChanges(Previous, Changes, Event.content),
			);

			const Documents = ProxyOf(State, "ExtHostDocuments");

			await Documents.$acceptModelChanged(Uri, Events, IsDirty);

			return undefined;
		},

		Shape: "ExtHostDocuments",
	},

	$acceptModelSaved: {
		Kind: "Notification",

		Proxy: "$acceptModelSaved",

		Run: async (Payload: any, State: ReverseState) => {
			const Uri = DocumentUriOf(Payload, "$acceptModelSaved");

			const Documents = ProxyOf(State, "ExtHostDocuments");

			await Documents.$acceptModelSaved(Uri);

			return undefined;
		},

		Shape: "ExtHostDocuments",
	},

	$acceptModelRemoved: {
		Kind: "Notification",

		Proxy: "$acceptDocumentsAndEditorsDelta",

		Run: async (Payload: any, State: ReverseState) => {
			const Uri = DocumentUriOf(Payload, "$acceptModelRemoved");

			State.Documents.delete(DocumentKeyOf(Uri));

			const DocumentsAndEditors = ProxyOf(
				State,

				"ExtHostDocumentsAndEditors",
			);

			await DocumentsAndEditors.$acceptDocumentsAndEditorsDelta({
				removedDocuments: [Uri],
			});

			return undefined;
		},

		Shape: "ExtHostDocumentsAndEditors",
	},

	"document.willSave": {
		Kind: "Notification",

		Proxy: "$participateInSave",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "document.willSave";

			const Uri = DocumentUriOf(Payload, Method);

			const Reason =
				typeof Payload?.reason === "number" &&
				Number.isFinite(Payload.reason)
					? Payload.reason
					: 1;

			const SaveParticipant = ProxyOf(
				State,

				"ExtHostDocumentSaveParticipant",
			);

			await SaveParticipant.$participateInSave(Uri, Reason);

			return undefined;
		},

		Shape: "ExtHostDocumentSaveParticipant",
	},

	$acceptDidCreateFiles: {
		Kind: "Notification",

		Proxy: "$onDidRunFileOperation",

		Run: async (Payload: any, State: ReverseState) => {
			const Files = FileTargetsOf(
				Payload,

				"$acceptDidCreateFiles",
			);

			const Events = ProxyOf(
				State,

				"ExtHostFileSystemEventService",
			);

			// FileOperation.CREATE = 0.
			await Events.$onDidRunFileOperation(0, Files);

			return undefined;
		},

		Shape: "ExtHostFileSystemEventService",
	},

	$acceptDidDeleteFiles: {
		Kind: "Notification",

		Proxy: "$onDidRunFileOperation",

		Run: async (Payload: any, State: ReverseState) => {
			const Files = FileTargetsOf(
				Payload,

				"$acceptDidDeleteFiles",
			);

			const Events = ProxyOf(
				State,

				"ExtHostFileSystemEventService",
			);

			// FileOperation.DELETE = 1.
			await Events.$onDidRunFileOperation(1, Files);

			return undefined;
		},

		Shape: "ExtHostFileSystemEventService",
	},

	$acceptDidRenameFiles: {
		Kind: "Notification",

		Proxy: "$onDidRunFileOperation",

		Run: async (Payload: any, State: ReverseState) => {
			const Files = RenamedFilesOf(
				Payload,

				"$acceptDidRenameFiles",
			);

			const Events = ProxyOf(
				State,

				"ExtHostFileSystemEventService",
			);

			// FileOperation.MOVE = 2.
			await Events.$onDidRunFileOperation(2, Files);

			return undefined;
		},

		Shape: "ExtHostFileSystemEventService",
	},

	$onDidReceiveMessage: {
		Kind: "Notification",

		Proxy: "$onMessage",

		Run: (Payload: any, State: ReverseState) =>
			DeliverWebviewMessage(Payload, State, "$onDidReceiveMessage"),

		Shape: "ExtHostWebviews",
	},

	$acceptActiveColorTheme: {
		Kind: "Notification",

		Proxy: "$onColorThemeChange",

		Run: async (Payload: any, State: ReverseState) => {
			const Kind = typeof Payload?.kind === "number" ? Payload.kind : 0;

			const Type =
				Kind === 1
					? "light"
					: Kind === 3
						? "hcDark"
						: Kind === 4
							? "hcLight"
							: "dark";

			const Theming = ProxyOf(State, "ExtHostTheming");

			await Theming.$onColorThemeChange(Type);

			return undefined;
		},

		Shape: "ExtHostTheming",
	},

	$acceptTerminalProcessData: {
		Kind: "Notification",

		Proxy: "$acceptTerminalProcessData",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$acceptTerminalProcessData";

			const Id = TerminalIdOf(Payload, Method);

			const Data = Array.isArray(Payload) ? Payload[1] : Payload?.data;

			const Terminal = ProxyOf(State, "ExtHostTerminalService");

			await Terminal.$acceptTerminalProcessData(
				Id,

				typeof Data === "string" ? Data : String(Data ?? ""),
			);

			return undefined;
		},

		Shape: "ExtHostTerminalService",
	},

	$acceptTerminalProcessExit: {
		Kind: "Notification",

		Proxy: "$acceptTerminalClosed",

		Run: async (Payload: any, State: ReverseState) => {
			const Id = TerminalIdOf(
				Payload,

				"$acceptTerminalProcessExit",
			);

			const Terminal = ProxyOf(State, "ExtHostTerminalService");

			await Terminal.$acceptTerminalClosed(
				Id,

				undefined,

				undefined,
			);

			NoteTerminalClosed(State, Id);

			return undefined;
		},

		Shape: "ExtHostTerminalService",
	},

	$acceptTerminalClosed: {
		Kind: "Notification",

		Proxy: "$acceptTerminalClosed",

		Run: async (Payload: any, State: ReverseState) => {
			const Record = TerminalRecordOf(Payload);

			const Id = TerminalIdOf(Payload, "$acceptTerminalClosed");

			const ExitCode =
				Record &&
				typeof Record === "object" &&
				typeof Record.exitCode === "number"
					? Record.exitCode
					: undefined;

			const ExitReason =
				Record &&
				typeof Record === "object" &&
				typeof Record.exitReason === "number"
					? Record.exitReason
					: undefined;

			const Terminal = ProxyOf(State, "ExtHostTerminalService");

			await Terminal.$acceptTerminalClosed(Id, ExitCode, ExitReason);

			NoteTerminalClosed(State, Id);

			return undefined;
		},

		Shape: "ExtHostTerminalService",
	},

	$acceptTerminalOpened: {
		Kind: "Notification",

		Proxy: "$acceptTerminalOpened",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$acceptTerminalOpened";

			const { Id, ExtHostTerminalId, Name, LaunchConfig, Pid } =
				TerminalOpenedOf(Payload, Method);

			const Terminal = ProxyOf(State, "ExtHostTerminalService");

			await Terminal.$acceptTerminalOpened(
				Id,

				ExtHostTerminalId,

				Name,

				LaunchConfig,
			);

			NoteTerminalOpened(State, Id);

			if (
				(typeof Pid === "number" && Number.isFinite(Pid)) ||
				(typeof Pid === "string" && Pid.length > 0)
			) {
				await Terminal.$acceptTerminalProcessId(Id, Pid);
			}

			return undefined;
		},

		Shape: "ExtHostTerminalService",
	},

	$acceptActiveTerminalChanged: {
		Kind: "Notification",

		Proxy: "$acceptActiveTerminalChanged",

		Run: async (Payload: any, State: ReverseState) => {
			const Record = TerminalRecordOf(Payload);

			const Raw =
				typeof Record === "object" && Record !== null
					? (Record.id ?? Record.terminalId ?? null)
					: Record;

			const Id =
				Raw === null || Raw === undefined
					? null
					: TerminalIdOf(Payload, "$acceptActiveTerminalChanged");

			const Terminal = ProxyOf(State, "ExtHostTerminalService");

			await Terminal.$acceptActiveTerminalChanged(Id);

			return undefined;
		},

		Shape: "ExtHostTerminalService",
	},

	$acceptTerminalStateChanged: {
		Kind: "Notification",

		Proxy: "$acceptTerminalInteraction",

		Run: async (Payload: any, State: ReverseState) => {
			const Record = TerminalRecordOf(Payload);

			if (
				Record &&
				typeof Record === "object" &&
				Record.interactedWith === false
			) {
				// The vanilla ext host can only flip `isInteractedWith` to
				// true; there is no event for clearing it.
				return undefined;
			}

			const Id = TerminalIdOf(
				Payload,

				"$acceptTerminalStateChanged",
			);

			const Terminal = ProxyOf(State, "ExtHostTerminalService");

			await Terminal.$acceptTerminalInteraction(Id);

			return undefined;
		},

		Shape: "ExtHostTerminalService",
	},

	$acceptTerminalShellIntegrationActivated: {
		Kind: "Notification",

		Proxy: "$shellIntegrationChange",

		Run: async (Payload: any, State: ReverseState) => {
			const Id = TerminalIdOf(
				Payload,

				"$acceptTerminalShellIntegrationActivated",
			);

			const ShellIntegration = ProxyOf(
				State,

				"ExtHostTerminalShellIntegration",
			);

			await ShellIntegration.$shellIntegrationChange(Id, false);

			return undefined;
		},

		Shape: "ExtHostTerminalShellIntegration",
	},

	$acceptTerminalCwdChange: {
		Kind: "Notification",

		Proxy: "$cwdChange",

		Run: async (Payload: any, State: ReverseState) => {
			const Record = TerminalRecordOf(Payload);

			const Id = TerminalIdOf(
				Payload,

				"$acceptTerminalCwdChange",
			);

			const Cwd = typeof Record?.cwd === "string" ? Record.cwd : "";

			const ShellIntegration = ProxyOf(
				State,

				"ExtHostTerminalShellIntegration",
			);

			await ShellIntegration.$cwdChange(Id, Cwd);

			return undefined;
		},

		Shape: "ExtHostTerminalShellIntegration",
	},

	$acceptTerminalShellExecutionStart: {
		Kind: "Notification",

		Proxy: "$shellExecutionStart",

		Run: async (Payload: any, State: ReverseState) => {
			const Record = TerminalRecordOf(Payload);

			const Id = TerminalIdOf(
				Payload,

				"$acceptTerminalShellExecutionStart",
			);

			const CommandLine =
				typeof Record?.commandLine === "string"
					? Record.commandLine
					: typeof Record?.command === "string"
						? Record.command
						: "";

			const Confidence =
				typeof Record?.confidence === "number" &&
				Number.isFinite(Record.confidence)
					? Record.confidence
					: 0;

			const IsTrusted = Record?.isTrusted === true;

			const Cwd =
				typeof Record?.cwd === "string" ? Record.cwd : undefined;

			const ShellIntegration = ProxyOf(
				State,

				"ExtHostTerminalShellIntegration",
			);

			await ShellIntegration.$shellExecutionStart(
				Id,

				false,

				CommandLine,

				Confidence,

				IsTrusted,

				Cwd,
			);

			return undefined;
		},

		Shape: "ExtHostTerminalShellIntegration",
	},

	$acceptTerminalShellExecutionEnd: {
		Kind: "Notification",

		Proxy: "$shellExecutionEnd",

		Run: async (Payload: any, State: ReverseState) => {
			const Record = TerminalRecordOf(Payload);

			const Id = TerminalIdOf(
				Payload,

				"$acceptTerminalShellExecutionEnd",
			);

			const CommandLine =
				typeof Record?.commandLine === "string"
					? Record.commandLine
					: typeof Record?.command === "string"
						? Record.command
						: "";

			const Confidence =
				typeof Record?.confidence === "number" &&
				Number.isFinite(Record.confidence)
					? Record.confidence
					: 0;

			const IsTrusted = Record?.isTrusted === true;

			const ExitCode =
				typeof Record?.exitCode === "number" &&
				Number.isFinite(Record.exitCode)
					? Record.exitCode
					: undefined;

			const ShellIntegration = ProxyOf(
				State,

				"ExtHostTerminalShellIntegration",
			);

			await ShellIntegration.$shellExecutionEnd(
				Id,

				CommandLine,

				Confidence,

				IsTrusted,

				ExitCode,
			);

			return undefined;
		},

		Shape: "ExtHostTerminalShellIntegration",
	},

	$acceptExecutedTerminalCommand: {
		Kind: "Notification",

		Proxy: "$acceptDidExecuteCommand",

		Run: async (Payload: any, State: ReverseState) => {
			const Record = TerminalRecordOf(Payload);

			const Id = TerminalIdOf(
				Payload,

				"$acceptExecutedTerminalCommand",
			);

			const Command: any = {
				commandLine:
					typeof Record?.commandLine === "string"
						? Record.commandLine
						: typeof Record?.command === "string"
							? Record.command
							: "",

				cwd: typeof Record?.cwd === "string" ? Record.cwd : undefined,

				exitCode:
					typeof Record?.exitCode === "number" &&
					Number.isFinite(Record.exitCode)
						? Record.exitCode
						: undefined,

				output:
					typeof Record?.output === "string"
						? Record.output
						: undefined,
			};

			const Terminal = ProxyOf(State, "ExtHostTerminalService");

			await Terminal.$acceptDidExecuteCommand(Id, Command);

			return undefined;
		},

		Shape: "ExtHostTerminalService",
	},

	ExtHostTaskService$onDidStartTask: {
		Kind: "Notification",

		Proxy: "$onDidStartTask",

		Run: async (Payload: any, State: ReverseState) => {
			const Args = Array.isArray(Payload) ? Payload : [Payload];

			const Task = ProxyOf(State, "ExtHostTask");

			await Task.$onDidStartTask(
				Args[0],

				Args[1] ?? 0,

				Args[2] ?? Args[0]?.task?.definition ?? {},

				Args[3],
			);

			return undefined;
		},

		Shape: "ExtHostTask",
	},

	ExtHostTaskService$onDidStartTaskProcess: {
		Kind: "Notification",

		Proxy: "$onDidStartTaskProcess",

		Run: async (Payload: any, State: ReverseState) => {
			const Value = UnwrapValue(Payload) ?? {};

			const Task = ProxyOf(State, "ExtHostTask");

			await Task.$onDidStartTaskProcess(Value);

			return undefined;
		},

		Shape: "ExtHostTask",
	},

	ExtHostTaskService$onDidEndTaskProcess: {
		Kind: "Notification",

		Proxy: "$onDidEndTaskProcess",

		Run: async (Payload: any, State: ReverseState) => {
			const Value = UnwrapValue(Payload) ?? {};

			const Task = ProxyOf(State, "ExtHostTask");

			await Task.$onDidEndTaskProcess(Value);

			return undefined;
		},

		Shape: "ExtHostTask",
	},

	ExtHostTaskService$onDidEndTask: {
		Kind: "Notification",

		Proxy: "$OnDidEndTask",

		Run: async (Payload: any, State: ReverseState) => {
			const Args = Array.isArray(Payload) ? Payload : [Payload];

			const Task = ProxyOf(State, "ExtHostTask");

			await Task.$OnDidEndTask(Args[0], Args[1]);

			return undefined;
		},

		Shape: "ExtHostTask",
	},

	$onDidChangeAuthenticationSessions: {
		Kind: "Notification",

		Proxy: "$onDidChangeAuthenticationSessions",

		Run: async (Payload: any, State: ReverseState) => {
			const Record =
				Payload && typeof Payload === "object" ? Payload : {};

			const RawId = Record.providerId ?? Record.id ?? Record.provider?.id;

			if (typeof RawId !== "string" || RawId.length === 0) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					"Cocoon:Reverse:MissingProviderId:$onDidChangeAuthenticationSessions",
				);
			}

			const Label =
				typeof Record.label === "string"
					? Record.label
					: typeof Record.provider?.label === "string"
						? Record.provider.label
						: RawId;

			const Filter = Array.isArray(Record.extensionIdFilter)
				? Record.extensionIdFilter.map((Each: any) => String(Each))
				: undefined;

			const Authentication = ProxyOf(
				State,

				"ExtHostAuthentication",
			);

			await Authentication.$onDidChangeAuthenticationSessions(
				RawId,

				Label,

				Filter,
			);

			return undefined;
		},

		Shape: "ExtHostAuthentication",
	},

	ExtHostDebug$onDidStartDebugSession: {
		Kind: "Notification",

		Proxy: "$acceptDebugSessionStarted",

		Run: async (Payload: any, State: ReverseState) => {
			const Session = DebugSessionDtoOf(
				Payload,

				"ExtHostDebug$onDidStartDebugSession",
			);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			await Debug.$acceptDebugSessionStarted(Session);

			return undefined;
		},

		Shape: "ExtHostDebugService",
	},

	ExtHostDebug$onDidTerminateDebugSession: {
		Kind: "Notification",

		Proxy: "$acceptDebugSessionTerminated",

		Run: async (Payload: any, State: ReverseState) => {
			const Session = DebugSessionDtoOf(
				Payload,

				"ExtHostDebug$onDidTerminateDebugSession",
			);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			await Debug.$acceptDebugSessionTerminated(Session);

			return undefined;
		},

		Shape: "ExtHostDebugService",
	},

	"$treeView:selectionChanged": {
		Kind: "Notification",

		Proxy: "$setSelectionAndFocus",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$treeView:selectionChanged";

			const ViewId = TreeViewIdOf(Payload, Method, "viewId");

			const Handles =
				StringListOf(Payload?.selectedHandles ?? Payload?.selection) ??
				[];

			const FocusRaw = Payload?.focus ?? Payload?.focusedHandle;

			const FocusedHandle =
				typeof FocusRaw === "string" && FocusRaw.length > 0
					? FocusRaw
					: typeof FocusRaw === "number" && Number.isFinite(FocusRaw)
						? String(FocusRaw)
						: undefined;

			const TreeViews = ProxyOf(State, "ExtHostTreeViews");

			await TreeViews.$setSelectionAndFocus(
				ViewId,

				Handles,

				FocusedHandle,
			);

			return undefined;
		},

		Shape: "ExtHostTreeViews",
	},

	"$treeView:collapseElement": {
		Kind: "Notification",

		Proxy: "$setExpanded",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$treeView:collapseElement";

			const ViewId = TreeViewIdOf(Payload, Method, "viewId");

			const HandleRaw = Payload?.elementHandle ?? Payload?.handle;

			if (typeof HandleRaw !== "string" || HandleRaw.length === 0) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					`Cocoon:Reverse:MissingTreeItemHandle:${Method}`,
				);
			}

			const TreeViews = ProxyOf(State, "ExtHostTreeViews");

			await TreeViews.$setExpanded(ViewId, HandleRaw, false);

			return undefined;
		},

		Shape: "ExtHostTreeViews",
	},

	"$treeView:expandElement": {
		Kind: "Notification",

		Proxy: "$setExpanded",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$treeView:expandElement";

			const ViewId = TreeViewIdOf(Payload, Method, "viewId");

			const HandleRaw = Payload?.elementHandle ?? Payload?.handle;

			if (typeof HandleRaw !== "string" || HandleRaw.length === 0) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					`Cocoon:Reverse:MissingTreeItemHandle:${Method}`,
				);
			}

			const TreeViews = ProxyOf(State, "ExtHostTreeViews");

			await TreeViews.$setExpanded(ViewId, HandleRaw, true);

			return undefined;
		},

		Shape: "ExtHostTreeViews",
	},

	"$treeView:visibilityChanged": {
		Kind: "Notification",

		Proxy: "$setVisible",

		Run: async (Payload: any, State: ReverseState) => {
			const ViewId = TreeViewIdOf(
				Payload,

				"$treeView:visibilityChanged",

				"viewId",
			);

			const Visible = Payload?.visible === true;

			const TreeViews = ProxyOf(State, "ExtHostTreeViews");

			await TreeViews.$setVisible(ViewId, Visible);

			return undefined;
		},

		Shape: "ExtHostTreeViews",
	},

	// =====================================================================
	// Legacy Mountain event shims mapped to vanilla ExtHostContext proxies
	// (reverse-legacy-mapping): file-watcher events, diagnostics mirror,
	// editor properties/position/diff, tab model and active/selection pushes.
	// Mountain's legacy method names and payloads are adapted here so the
	// ext host sees vanilla `$` method signatures.
	// =====================================================================

	"$fileWatcher:event": {
		Kind: "Notification",

		Proxy: "$onFileEvent",

		Run: async (Payload: any, State: ReverseState) => {
			const Events = FileWatcherEventsOf(Payload);

			const FileSystemEvents = ProxyOf(
				State,

				"ExtHostFileSystemEventService",
			);

			await FileSystemEvents.$onFileEvent(Events);

			return undefined;
		},

		Shape: "ExtHostFileSystemEventService",
	},

	$acceptDiagnosticsChanged: {
		Kind: "Notification",

		Proxy: "$acceptMarkersChange",

		Run: async (Payload: any, State: ReverseState) => {
			const Markers = DiagnosticsMarkerDataOf(Payload);

			if (Markers.length === 0) return undefined;

			const Diagnostics = ProxyOf(State, "ExtHostDiagnostics");

			await Diagnostics.$acceptMarkersChange(Markers);

			return undefined;
		},

		Shape: "ExtHostDiagnostics",
	},

	// =====================================================================
	// Diagnostics: vanilla `$acceptMarkersChange` alias.
	// State machine (Mountain-owned): OwnerMarkersSet -> MarkersChanged ->
	// MarkersCleared. Invariants: each changed URI is forwarded once with its
	// exact full marker DTOs (an empty array on clear), so the ext-host
	// mirror's `getDiagnostics(uri)` matches the markers sent and
	// `onDidChangeDiagnostics` fires once per changed URI.
	// Vanilla workbench/ext-host senders pass `[[uriComponents, markers], ...]`
	// directly (also accepted as `{ data: [...] }` or `{ entries: [...] }`);
	// the legacy `$acceptDiagnosticsChanged` route above keeps accepting
	// Mountain's `{ owner, uris, entries }` payload. Both routes share
	// `DiagnosticsMarkerDataOf`, which normalizes URI components, preserves
	// full marker DTOs, and emits one deduplicated pair per changed URI.
	// =====================================================================

	$acceptMarkersChange: {
		Kind: "Notification",

		Proxy: "$acceptMarkersChange",

		Run: async (Payload: any, State: ReverseState) => {
			const Markers = DiagnosticsMarkerDataOf(Payload);

			if (Markers.length === 0) return undefined;

			const Diagnostics = ProxyOf(State, "ExtHostDiagnostics");

			await Diagnostics.$acceptMarkersChange(Markers);

			return undefined;
		},

		Shape: "ExtHostDiagnostics",
	},

	$acceptVisibleEditorsChanged: {
		Kind: "Notification",

		Proxy: "$acceptDocumentsAndEditorsDelta",

		Run: async (Payload: any, State: ReverseState) => {
			const Uris = VisibleEditorUrisOf(Payload);

			await SyncVisibleEditors(State, Uris);

			return undefined;
		},

		Shape: "ExtHostDocumentsAndEditors",
	},

	$acceptTabsChanged: {
		Kind: "Notification",

		Proxy: "$acceptEditorTabModel",

		Run: async (Payload: any, State: ReverseState) => {
			const TabGroups = TabGroupsOf(Payload);

			if (TabGroups.length === 0) return undefined;

			const EditorTabs = ProxyOf(State, "ExtHostEditorTabs");

			await EditorTabs.$acceptEditorTabModel(TabGroups);

			return undefined;
		},

		Shape: "ExtHostEditorTabs",
	},

	$acceptVisibleRangesChanged: {
		Kind: "Notification",

		Proxy: "$acceptEditorPropertiesChanged",

		Run: async (Payload: any, State: ReverseState) => {
			const Record = EditorEventRecordOf(Payload);

			const Uri = EditorEventUriOf(
				Record,

				"$acceptVisibleRangesChanged",
			);

			const EditorId = await EnsureEditorForUri(
				State,

				Uri,

				EditorPositionOf(Record),
			);

			if (EditorId === undefined) return undefined;

			const Editors = ProxyOf(State, "ExtHostEditors");

			await Editors.$acceptEditorPropertiesChanged(EditorId, {
				visibleRanges: RangeDtosOf(
					Record?.visibleRanges ?? Record?.ranges,
				),
			});

			return undefined;
		},

		Shape: "ExtHostEditors",
	},

	$acceptTextEditorOptionsChanged: {
		Kind: "Notification",

		Proxy: "$acceptEditorPropertiesChanged",

		Run: async (Payload: any, State: ReverseState) => {
			const Record = EditorEventRecordOf(Payload);

			const Uri = EditorEventUriOf(
				Record,

				"$acceptTextEditorOptionsChanged",
			);

			const EditorId = await EnsureEditorForUri(
				State,

				Uri,

				EditorPositionOf(Record),
			);

			if (EditorId === undefined) return undefined;

			const Editors = ProxyOf(State, "ExtHostEditors");

			await Editors.$acceptEditorPropertiesChanged(EditorId, {
				options: EditorOptionsDtoOf(Record?.options ?? Record),
			});

			return undefined;
		},

		Shape: "ExtHostEditors",
	},

	$acceptTextEditorDiffInformationChanged: {
		Kind: "Notification",

		Proxy: "$acceptEditorDiffInformation",

		Run: async (Payload: any, State: ReverseState) => {
			const Record = EditorEventRecordOf(Payload);

			const ModifiedUri = NormalizeUri(
				Record?.modifiedUri ?? Record?.modified ?? Record?.uri,
			);

			if (!ModifiedUri || typeof ModifiedUri.scheme !== "string") {
				return undefined;
			}

			const EditorId = await EnsureEditorForUri(State, ModifiedUri);

			if (EditorId === undefined) return undefined;

			const OriginalRaw = Record?.originalUri ?? Record?.original;

			const OriginalUri =
				OriginalRaw === undefined || OriginalRaw === null
					? undefined
					: NormalizeUri(OriginalRaw);

			const Changes = Array.isArray(Record?.changes)
				? Record.changes
				: [];

			const DiffInformation =
				!OriginalUri || typeof OriginalUri.scheme !== "string"
					? undefined
					: [
							{
								changes: Changes.map(DiffLineChangeOf),

								documentVersion:
									typeof Record?.documentVersion === "number"
										? Record.documentVersion
										: 0,

								modified: ModifiedUri,

								original: OriginalUri,
							},
						];

			const Editors = ProxyOf(State, "ExtHostEditors");

			await Editors.$acceptEditorDiffInformation(
				EditorId,

				DiffInformation,
			);

			return undefined;
		},

		Shape: "ExtHostEditors",
	},

	$acceptTextEditorViewColumnChanged: {
		Kind: "Notification",

		Proxy: "$acceptEditorPositionData",

		Run: async (Payload: any, State: ReverseState) => {
			const Record = EditorEventRecordOf(Payload);

			const Uri = EditorEventUriOf(
				Record,

				"$acceptTextEditorViewColumnChanged",
			);

			const EditorId = await EnsureEditorForUri(
				State,

				Uri,

				EditorPositionOf(Record),
			);

			if (EditorId === undefined) return undefined;

			const Editors = ProxyOf(State, "ExtHostEditors");

			await Editors.$acceptEditorPositionData({
				[EditorId]: EditorPositionOf(Record),
			});

			return undefined;
		},

		Shape: "ExtHostEditors",
	},

	"window.didChangeTextEditorSelection": {
		Kind: "Notification",

		Proxy: "$acceptEditorPropertiesChanged",

		Run: async (Payload: any, State: ReverseState) => {
			const Record = EditorEventRecordOf(Payload);

			const Uri = EditorEventUriOf(
				Record,

				"window.didChangeTextEditorSelection",
			);

			const EditorId = await EnsureEditorForUri(
				State,

				Uri,

				EditorPositionOf(Record),
			);

			if (EditorId === undefined) return undefined;

			const Editors = ProxyOf(State, "ExtHostEditors");

			await Editors.$acceptEditorPropertiesChanged(EditorId, {
				selections: {
					selections: SelectionDtosOf(
						Record?.selections ?? Record?.selection,
					),
				},
			});

			if (typeof Record?.viewColumn === "number") {
				await Editors.$acceptEditorPositionData({
					[EditorId]: EditorPositionOf(Record),
				});
			}

			return undefined;
		},

		Shape: "ExtHostEditors",
	},

	"window.didChangeActiveTextEditor": {
		Kind: "Notification",

		Proxy: "$acceptDocumentsAndEditorsDelta",

		Run: async (Payload: any, State: ReverseState) => {
			const Record = EditorEventRecordOf(Payload);

			const Uri = NormalizeUri(Record?.uri ?? Record?.resource);

			const DocumentsAndEditors = ProxyOf(
				State,

				"ExtHostDocumentsAndEditors",
			);

			if (!Uri || typeof Uri.scheme !== "string") {
				await DocumentsAndEditors.$acceptDocumentsAndEditorsDelta({
					newActiveEditor: null,
				});

				return undefined;
			}

			const EditorId = await EnsureEditorForUri(
				State,

				Uri,

				EditorPositionOf(Record),
			);

			if (EditorId === undefined) return undefined;

			await DocumentsAndEditors.$acceptDocumentsAndEditorsDelta({
				newActiveEditor: EditorId,
			});

			const Editors = ProxyOf(State, "ExtHostEditors");

			await Editors.$acceptEditorPropertiesChanged(EditorId, {
				selections: {
					selections: SelectionDtosOf(
						Record?.selections ?? Record?.selection,
					),
				},
			});

			return undefined;
		},

		Shape: "ExtHostDocumentsAndEditors",
	},

	ExtHostDebug$sendDAMessage: {
		Kind: "Notification",

		Proxy: "$sendDAMessage",

		Run: async (Payload: any, State: ReverseState) => {
			const { Handle, Message } = DebugAdapterMessageOf(
				Payload,

				"ExtHostDebug$sendDAMessage",
			);

			const Debug = ProxyOf(State, "ExtHostDebugService");

			await Debug.$sendDAMessage(Handle, Message);

			return undefined;
		},

		Shape: "ExtHostDebugService",
	},

	// =====================================================================
	// Vanilla ExtHostDebugService notification names (debug flow).
	// The workbench-originated `ExtHostDebugService$*` names are primary;
	// Mountain's legacy `ExtHostDebug$*` names above stay as aliases.
	// =====================================================================

	ExtHostDebugService$acceptDebugSessionStarted: {
		Kind: "Notification",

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
		Kind: "Notification",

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

	ExtHostDebugService$sendDAMessage: {
		Kind: "Notification",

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

	ExtHostDebugService$acceptStackFrameFocus: {
		Kind: "Notification",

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

	// =====================================================================
	// Vanilla workbench file-event route: accepts the
	// ext-host `$onFileEvent` method name directly. Mountain's legacy
	// `$fileWatcher:event` route remains the alias for the same normalizer.
	// =====================================================================

	$onFileEvent: {
		Kind: "Notification",

		Proxy: "$onFileEvent",

		Run: async (Payload: any, State: ReverseState) => {
			const Events = FileWatcherEventsOf(Payload, "$onFileEvent");

			const FileSystemEvents = ProxyOf(
				State,

				"ExtHostFileSystemEventService",
			);

			await FileSystemEvents.$onFileEvent(Events);

			return undefined;
		},

		Shape: "ExtHostFileSystemEventService",
	},

	...TerminalNotifications(),
};

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	TaskFlowNotificationRoutes(),
);

// =========================================================================
// Editor / selection / active-editor / tab event flow
//
// `Protocol/EditorFlow.ts` owns the full state machine (documents, editors
// keyed by id, visible editors, active editor, tab groups/tabs) and the
// argument converters. The routes below register the vanilla workbench names
// (`ExtHost*$<method>`) and replace the earlier legacy Mountain shims with the
// same full-state handlers, so both spellings share one state and one
// invariant set. `$acceptModelAdded` / `$acceptModelRemoved` remain the
// document lifecycle entry points; the legacy keys stay present for the
// dispatcher and the key-list tests.
// =========================================================================

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	BuildEditorFlowRoutes(),
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	{
		$onMessage: {
			Kind: "Notification",

			Proxy: "$onMessage",

			Run: (Payload: any, State: ReverseState) =>
				DeliverWebviewMessage(Payload, State, "$onMessage"),

			Shape: "ExtHostWebviews",
		},

		$shutdown: {
			Kind: "Notification",

			Proxy: "$drainExtensionLocks",

			Run: (_Payload: any, State: ReverseState) =>
				TerminateExtensionHost(State, "$shutdown"),

			Shape: "ExtHostExtensionService",
		},

		"extensionHost.close": {
			Kind: "Notification",

			Proxy: "$drainExtensionLocks",

			Run: (_Payload: any, State: ReverseState) =>
				TerminateExtensionHost(State, "extensionHost.close"),

			Shape: "ExtHostExtensionService",
		},

		"extensionHost.reload": {
			Kind: "Notification",

			Proxy: "$drainExtensionLocks",

			Run: (_Payload: any, State: ReverseState) =>
				TerminateExtensionHost(State, "extensionHost.reload"),

			Shape: "ExtHostExtensionService",
		},
	},
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	{
		$onDidChangeBreakpoints: {
			Kind: "Notification",

			Proxy: "$acceptBreakpointsDelta",

			Run: (Payload: any, State: ReverseState) =>
				ApplyBreakpointDelta(
					Payload,

					State,

					"$onDidChangeBreakpoints",
				),

			Shape: "ExtHostDebugService",
		},

		ExtHostDebugService$acceptBreakpointsDelta: {
			Kind: "Notification",

			Proxy: "$acceptBreakpointsDelta",

			Run: (Payload: any, State: ReverseState) =>
				ApplyBreakpointDelta(
					Payload,

					State,

					"ExtHostDebugService$acceptBreakpointsDelta",
				),

			Shape: "ExtHostDebugService",
		},
	},
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	DebugSessionActivityRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	DocumentMetadataRoutes(),
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	CustomEditorNotificationRoutes(),
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	WorkspaceAcceptanceRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	{
		$shutdown: {
			Kind: "Notification",

			Proxy: "$drainExtensionLocks",

			Run: (Payload: any, State: ReverseState) =>
				RequestExtensionHostTermination(State, "$shutdown", Payload),

			Shape: "ExtHostExtensionService",
		},

		"extensionHost.close": {
			Kind: "Notification",

			Proxy: "$drainExtensionLocks",

			Run: (Payload: any, State: ReverseState) =>
				RequestExtensionHostTermination(
					State,

					"extensionHost.close",

					Payload,
				),

			Shape: "ExtHostExtensionService",
		},

		"extensionHost.reload": {
			Kind: "Notification",

			Proxy: "$drainExtensionLocks",

			Run: (Payload: any, State: ReverseState) =>
				RequestExtensionHostTermination(
					State,

					"extensionHost.reload",

					Payload,
				),

			Shape: "ExtHostExtensionService",
		},
	},
);

// =========================================================================
// Webview binary messages and state round-trip.
//
// End-to-end wire contract for the Sky bridge <-> Mountain <-> Cocoon path:
//
//   ExtHostWebview.postMessage(message)
//     -> Relay.EncodeWebviewPostMessage([handle, jsonMessage, ...VSBuffer])
//     -> gRPC webview.postMessage { handle, message, buffers: [base64] }
//     -> Mountain Track/Effect/.../Webview.rs emits sky://webview/post-message
//     -> Sky InstallWebView decodes `buffers`, revives
//        `$$vscode_array_buffer_reference$$` placeholders and calls
//        IOverlayWebview.postMessage(message, ArrayBuffers)
//
//   IOverlayWebview.onMessage({ message, transfer })
//     -> Sky InstallWebView serializes ArrayBuffers/typed arrays into
//        placeholders + base64 `buffers`
//     -> cocoon:notify webview.message { handle, message, buffers }
//     -> Mountain Cocoon::Notify -> Cocoon Reverse `webview.message`
//     -> DeliverWebviewMessage -> ExtHostWebviews.$onMessage(
//          handle, jsonMessage, { value: [VSBuffer...] })
//
// State machine: WebviewCreated -> MessagePosted(buffers) -> MessageReceived
//   -> StateSaved (webview.state persisted by the workbench serializer) ->
//   PanelDeserialized (Sky `webview.deserialize` initData.state ->
//   ExtHostWebviewPanels.$deserializeWebviewPanel ->
//   WebviewPanelSerializer.deserializeWebviewPanel(panel, state)).
//
// Invariants:
// - Binary bytes round-trip exactly (base64 -> ArrayBuffer/VSBuffer copies).
// - Empty buffer lists stay `[]`/`{ value: [] }`; empty buffers stay zero-byte
//   buffers (no placeholder buffer is ever synthesized).
// - Panel state survives `$deserializeWebviewPanel` as `initData.state`.
// - A JSON-string message without buffers keeps the plain JSON.parse fast path.
// =========================================================================

// =========================================================================
// Reverse-audit residuals.
//
// `url:openExternal` was previously allowlisted as a Wind Node-tier channel
// that never reached the ext host. Mountain's `NativeHost/OpenExternal` does
// send it to `cocoon-main` with `{ openerId, uri }` when an extension
// registered an external URI opener; map it to the vanilla
// `ExtHostUriOpeners.$openUri(openerId, { resolvedUri, sourceUri }, token)`
// so `vscode.window.registerExternalUriOpener` handlers actually fire.
//
// `$provideInlineEdits` / `$provideMappedEdits` are retired and no longer
// sent by Mountain: `Environment/LanguageFeatureProvider` refuses both
// provider kinds with `NotImplemented` (the compiled ext host has no such
// methods; mapped edits use `ExtHostCodeMapper.$mapCode`). Neither method is
// a reverse table key or an audit allowlist entry; the allowlist entries were
// dropped when the test tables were synced.
//
// Dynamic passthrough limits: generic `cocoon:notify` / `cocoon:request`,
// `ProxyCocoon`, `Vine::Client::SendNotification`/`SendRequest`,
// `InvokeProvider`, and `DispatchMatch` forward caller-supplied method names;
// the static audit allowlists those files and only extracts literal call sites,
// so a new dynamically-named method can still reach an unmapped route and
// answer `Cocoon:Reverse:Unmapped*` at runtime.
//
// Custom-editor Sky calls no longer bypass Mountain state: Sky's reviver and
// its `ICustomEditorModel` call Mountain's `webview.customEditor.*` effects
// (`DispatchFrontendCommand`), which update `CustomEditorProvider` and proxy
// to the existing `ExtHostCustomEditors$createCustomDocument`,
// `$resolveCustomEditor`, `$disposeCustomDocument`, `$onSave`, `$onSaveAs`,
// `$undo`, `$redo`, `$revert` and `$disposeEdits` routes below. The ext-host
// `$onDidEdit`/`$onContentChange` relays still carry no text, so the
// `sky://editor/apply-text-edits` metadata (phase/editId/label/dirty) is what
// Sky's model consumes.
// =========================================================================

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	{
		"url:openExternal": {
			Kind: "Notification",

			Proxy: "$openUri",

			Run: async (Payload: any, State: ReverseState) => {
				const OpenerIdRaw =
					Payload?.openerId ?? Payload?.openerID ?? Payload?.id;

				const OpenerId =
					typeof OpenerIdRaw === "string"
						? OpenerIdRaw
						: OpenerIdRaw !== undefined && OpenerIdRaw !== null
							? String(OpenerIdRaw)
							: "";

				if (!OpenerId) {
					throw new GrpcError(
						GrpcStatus.InvalidArgument,

						"Cocoon:Reverse:MissingOpenerId:url:openExternal",
					);
				}

				const UriRaw =
					Payload?.uri ?? Payload?.url ?? Payload?.resolvedUri;

				if (UriRaw === undefined || UriRaw === null || UriRaw === "") {
					throw new GrpcError(
						GrpcStatus.InvalidArgument,

						"Cocoon:Reverse:MissingUri:url:openExternal",
					);
				}

				const Uri = NormalizeUri(UriRaw);

				const Openers = ProxyOf(State, "ExtHostUriOpeners");

				await Openers.$openUri(
					OpenerId,

					{ resolvedUri: Uri, sourceUri: Uri },

					CancellationTokenStub,
				);

				return undefined;
			},

			Shape: "ExtHostUriOpeners",
		},
	},
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	ProviderNotificationRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	LanguageSecretNotificationRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	ExtHostCallbackNotificationRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	LanguageModelNotificationRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	LanguageFeatureLifecycleNotificationRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	TrustMcpNotificationRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	LanguageModelNotebookNotificationRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	AuthMcpNotificationRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	TestingNotificationRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	PowerNotificationRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	LowFrequencyCallbackNotificationRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	ScmNotificationRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	CommentsLfAuthCommentNotificationRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	DebugRenameNotificationRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	WorkbenchCallbackNotificationRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	EmbeddingNotificationRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	NotebookSerializerNotificationRoutes,
);

// Bare `$acceptEditorViewColumns` alias for the existing prefixed notebook
// editor route; the prefixed route body is reused.

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	{
		$acceptEditorViewColumns:
			ReverseNotifications[
				"ExtHostNotebookEditors$acceptEditorViewColumns"
			],
	},
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	WindowStateNotificationRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	InsetNotificationRoutes,
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	{
		ExtHostNotebookDocuments$acceptModelChanged:
			NotebookDocumentChangeRoute,
	},
);

Object.assign(
	ReverseNotifications as unknown as Record<string, ReverseRoute>,

	{
		ExtHostNotebookDocuments$acceptModelChanged: NotebookModelChangeRoute,
	},
);

export default ReverseNotifications;
