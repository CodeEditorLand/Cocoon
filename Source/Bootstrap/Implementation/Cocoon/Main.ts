/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Main.ts: composition root that hosts the vanilla VS Code extension host.
 *
 * @module Bootstrap/Cocoon/Main
 *
 * ## Contract
 *
 * - Composition root only: delegates to the protocol boundaries
 *   `Protocol/Rest` (`ResolveOut`), `Protocol/InitData` (`BuildInitData`),
 *   `Protocol/Socket` (`TransportPlan`/`SocketSource`/`Listen`/`Inherited`),
 *   `Bootstrap/Cocoon/Port` (`RunPort` for the shared Ready/InitData/Initialized
 *   handshake), `Protocol/MainContext`
 *   (`NewLedger`, `Snapshot`), `Bridge/MainContext` (`RegisterBridge`),
 *   `Protocol/Drive` (`Drive`), `Protocol/Reverse` (`CreateReverse`),
 *   `Hooks/Debug` (`Register`, `Start`), `Bootstrap/Cocoon/Hosting`
 *   (`HostingPlan`), `Bootstrap/Cocoon/Child`
 *   (`RunChild`), `Bootstrap/Cocoon/Worker` (`RunWorker`),
 *   `Bootstrap/Cocoon/Stdio` (`RunStdio`) and wires `/health`
 *   `bridge.MainContext`.
 * - `RunParent() -> Promise<void>`: listens on a named pipe/socket, imports the vanilla extension host in-process (no child spawn), runs the Ready/Initialized/RPC handshake, registers `MainContext` handlers, and drives the workspace, configuration, and extension services.
 * - Single process: the same process that owns the IPC listener sets `_VSCODE_FILE_ROOT` and imports `extensionHostProcess.js`; there is no `--child` respawn.
 * - `MUST` forward `SIGINT`/`SIGTERM` into the listener `Cleanup()` (destroy sockets, close server, remove socket file) and exit 0.
 * - `MUST` start the Cocoon Vine gRPC server (`Protocol/Server` `Start()`,
 *   `127.0.0.1:${COCOON_GRPC_PORT || 50052}`) beside the socket listener and
 *   stop it (`Stop()`) from `Cleanup()`.
 * - `HandleConnection` bridges the accepted ext-host protocol connection to the
 *   Vine gRPC server: it registers the connection as a `Protocol/Server`
 *   `ExtHostSink` (`AttachExtHost`, cleared by `DetachExtHost` on close) and
 *   installs `SetMountainHandlers` once. `SendMountainNotification` method
 *   `extensionHostMessage` always forwards the `{ data: number[] }` bytes to
 *   the ext-host connection (`SendToExtHost`, `VSBuffer.wrap`). After the RPC
 *   handshake (`StartHost` captures `RPC`/`ExtHostContext` and creates the
 *   `Protocol/Reverse` dispatcher) every other request/notification is
 *   dispatched to the vanilla extension host's `ExtHostContext` proxies
 *   (`webview.message`, `webview.dispose`, `webview.viewState`,
 *   `webview.resolveView`, `webview.deserialize`, `progress.cancel`,
 *   `configuration.changed`, `configuration.change`,
 *   `$acceptConfigurationChanged`, `$initializeConfiguration`,
 *   `$deltaWorkSpaceFolders`, `$deltaExtensions`, `$activateByEvent`,
 *   `tree.handleDrag`,
 *   `tree.handleDrop`, `tree.releaseDragOperation`,
 *   `scm.provideOriginalResource`, `scm.provideHistoryItems`,
 *   `scm.provideArtifactGroups`, `scm.provideArtifacts`, `scm.validateInput`,
 *   `debug.focusStackFrame`, `ExtHostCustomEditors$onSaveCustomDocument`,
 *   `ExtHostCustomEditors$resolveCustomEditor`, the language-feature routes
 *   (`$provide*`, `$prepareCallHierarchyItems`, `$prepareTypeHierarchyItems`,
 *   `$resolveRenameLocation`, `$provideFileDecoration`) and the
 *   non-language-feature reverse families (`$acceptModelAdded`,
 *   `$acceptModelChanged`, `$acceptModelSaved`, `$acceptModelRemoved`,
 *   `document.willSave`, `$acceptDidCreateFiles`, `$acceptDidDeleteFiles`,
 *   `$acceptDidRenameFiles`, `$onDidReceiveMessage`, `$acceptActiveColorTheme`,
 *   `$acceptTerminalProcessData`, `$acceptTerminalProcessExit`,
 *   `$acceptTerminalClosed`, `$acceptTerminalOpened`,
 *   `$acceptActiveTerminalChanged`, `$acceptTerminalStateChanged`,
 *   `$acceptTerminalShellIntegrationActivated`, `$acceptTerminalCwdChange`,
 *   `$acceptTerminalShellExecutionStart`,
 *   `$acceptTerminalShellExecutionEnd`, `$acceptExecutedTerminalCommand`,
 *   the extension pseudoterminal input/lifecycle routes
 *   `$acceptProcessInput`, `$acceptProcessShutdown`,
 *   `$acceptProcessRequestCwd`, `$acceptProcessRequestInitialCwd`,
 *   `$acceptProcessResize`, `$acceptProcessAckDataEvent`,
 *   `$acceptProcessRequestLatency`, `$acceptTerminalSelection`,
 *   `$acceptDefaultProfile`, `$acceptTerminalShellType`,
 *   `$acceptTerminalDimensions`, `$acceptTerminalMaximumDimensions`,
 *   `$acceptTerminalTitleChange`, `$acceptTerminalProcessId`,
 *   `$activateLink`, `$acceptTerminalInteraction`,
 *   `$initEnvironmentVariableCollections`, `$startExtensionTerminal`,
 *   `$provideLinks`, `$provideTerminalCompletions`,
 *   `$provideTerminalQuickFixes`, `$createContributedProfileTerminal`,
 *   `$shellIntegrationChange`, `$cwdChange`, `$shellExecutionStart`,
 *   `$shellExecutionEnd`, `$shellExecutionData`, `$shellEnvChange`,
 *   `$closeTerminal` and their `ExtHostTerminalService$*` /
 *   `ExtHostTerminalShellIntegration$*` aliases,
 *   `ExtHostTaskService$onWillStartTask`,
 *   `ExtHostTaskService$onDidStartTask`,
 *   `ExtHostTaskService$onDidStartTaskProcess`,
 *   `ExtHostTaskService$onDidEndTaskProcess`,
 *   `ExtHostTaskService$onDidEndTask`,
 *   `ExtHostTaskService$fetchTasks`, `ExtHostTaskService$executeTask`,
 *   `ExtHostTaskService$getTaskExecution`,
 *   `ExtHostTaskService$terminateTask`,
 *   `ExtHostTask$*` task aliases, `$onDidChangeAuthenticationSessions`,
 *   `ExtHostAuthentication$getSession`, `ExtHostAuthentication$getAccounts`,
 *   `ExtHostDebugService$acceptDebugSessionStarted`,
 *   `ExtHostDebugService$acceptDebugSessionTerminated`,
 *   `ExtHostDebugService$acceptStackFrameFocus`,
 *   `ExtHostStatusBar$ProvideStatusbarTooltip`,
 *   `ExtHostCommands$ExecuteContributedCommand`, `$treeView:*`,
 *   `$getChildren`, `$provideTreeChildren`, `ExtHostTreeView$getChildren`,
 *   `$provideTextDocumentContent`,
 *   `ExtHostDebugService$resolveDebugConfiguration`,
 *   `ExtHostDebugService$resolveDebugConfigurationWithSubstitutedVariables`,
 *   `ExtHostDebugService$provideDebugConfigurations`,
 *   `ExtHostDebugService$substituteVariables`,
 *   `ExtHostDebugService$provideDebugAdapter`,
 *   `ExtHostDebugService$startDASession`,
 *   `ExtHostDebugService$stopDASession`,
 *   `ExtHostDebugService$sendDAMessage`,
 *   their legacy `ExtHostDebug$*` aliases
 *   (`$onDidStartDebugSession`/`$onDidTerminateDebugSession`,
 *   `$resolveDebugConfiguration`, `$createDebugAdapterDescriptor`,
 *   `$resolveDebugConfigurationWithSubstitutedVariables`,
 *   `$provideDebugConfigurations`, `$substituteVariables`,
 *   `$startDASession`, `$stopDASession`, `$sendDAMessage`, `$sendDAPRequest`),
 *   `$fileWatcher:event`, `$onFileEvent`, `$acceptDiagnosticsChanged`,
 *   `$acceptMarkersChange`,
 *   `ExtHostDocumentsAndEditors$acceptDocumentsAndEditorsDelta`,
 *   `ExtHostEditors$acceptEditorPropertiesChanged`,
 *   `ExtHostEditors$acceptEditorPositionData`,
 *   `ExtHostEditors$acceptEditorDiffInformation`,
 *   `ExtHostEditors$acceptEditorVisibleRangesChanged`,
 *   `ExtHostEditorTabs$acceptEditorTabModel`,
 *   `ExtHostEditorTabs$acceptTabGroupUpdate`,
 *   `ExtHostEditorTabs$acceptTabOperation`,
 *   `$acceptVisibleEditorsChanged`, `$acceptTabsChanged`,
 *   `$acceptVisibleRangesChanged`, `$acceptTextEditorOptionsChanged`,
 *   `$acceptTextEditorDiffInformationChanged`,
 *   `$acceptTextEditorViewColumnChanged`,
 *   `window.didChangeTextEditorSelection`, `window.didChangeActiveTextEditor`,
 *   `$acceptEditorVisibleRangesChanged`,
 *   `ExtHostTreeView$getTreeItem`, `ExtHostTesting$runTests`,
 *   `ExtHostTesting$runControllerTests`,
 *   `ExtHostWebviewPanels$deserializeWebviewPanel`, `fs.stat`, `fs.readdir`,
 *   `fs.readFile`, `fs.writeFile`, `fs.mkdir`, `fs.delete`, `fs.rename`,
 *   `fs.copy`, `fs.watch`, `fs.unwatch`, `fs.open`, `fs.close`, `fs.read`,
 *   `fs.write`, `fs.acceptProviderInfos`); unmapped methods answer
 *   `GrpcError(NotFound/Unimplemented, "Cocoon:Reverse:UnmappedRequest/Notification:<method>")`.
 *   Before the handshake the same handlers answer `GrpcStatus.Unimplemented`
 *   (`Cocoon:Server:UnmappedRequest/Notification:<method>`) instead of
 *   hanging. Ext-host frames are relayed back to Mountain by `Protocol/Server`
 *   as `MountainService/SendCocoonNotification` `extensionHostMessage` (the
 *   `cocoon:extensionHostReply` shape).
 * - Refuses a missing Rest output when no candidate holds the extension-host entry (mechanism: `throw new Error` in `ResolveOut`).
 *
 * ## Limits
 *
 * - In-process hosting means an extension-host crash exits the Cocoon process; Mountain's health monitor owns restart.
 * - `MainContext` handlers are classified by `Protocol/MainContext` and wired
 *   through `Bridge/MainContext` (`RegisterBridge`): the six bootstrap replies
 *   are native, `Relay` methods forward through `Protocol/Relay` (`CreateRelay`,
 *   loopback gRPC to Mountain's `Vine.CocoonService/ProcessMountainRequest`
 *   with the `VINE_AUTH_TOKEN` header; route policy from `Configuration/Route`)
 *   or record a no-transport reason, and `Upstream` methods record an explicit
 *   reason that resolves `undefined`.
 * - `ProcessMountainRequest` has no generic `Method` -> `RPCProtocol` mapping:
 *   only the `Protocol/Reverse` table (`webview.*`, `progress.cancel`, `tree.*`,
 *   `scm.*`, `debug.focusStackFrame`, `quickInput.*`, `decorations.provide`,
 *   `uri.handle`, `test.*`, `configuration.*`, `$acceptConfigurationChanged`,
 *   `$initializeConfiguration`, `$delta*`, `$activateByEvent`, the two
 *   `ExtHostCustomEditors$*` legacy shim names, the
 *   `$provide*`/`$prepare*` language-feature set and the model/document,
 *   file-operation, terminal, task, debug-session, authentication, status-bar,
 *   command and tree reverse families listed above) reaches the ext-host
 *   proxies. Mountain's legacy shim methods with no vanilla ext-host method
 *   (`$shutdown`, `extensionHost.close`/`reload`, `$acceptCommandExecuted`,
 *   `ExtHostWebviewPanels$serializeAllWebviewPanels`, Wind's
 *   Node-tier channel methods and any other method) answer explicit
 *   `Cocoon:Reverse:Unmapped*` errors. The legacy event/request shims
 *   (`$fileWatcher:event`, `$acceptDiagnosticsChanged`, `$acceptMarkersChange`,
 *   `$acceptVisibleEditorsChanged`, `$acceptTabsChanged`,
 *   `$acceptVisibleRangesChanged`, `$acceptTextEditorOptionsChanged`,
 *   `$acceptTextEditorDiffInformationChanged`,
 *   `$acceptTextEditorViewColumnChanged`, `window.didChangeTextEditorSelection`,
 *   `window.didChangeActiveTextEditor`, `ExtHostTreeView$getTreeItem`,
 *   `ExtHostTesting$runTests`/`$runControllerTests`,
 *   `ExtHostWebviewPanels$deserializeWebviewPanel`) are mapped by
 *   `Protocol/Reverse` to their vanilla proxies. `$onFileEvent` accepts the
 *   vanilla `FileSystemEvents` shape (`{ session?, created, changed, deleted }`
 *   URI arrays) from the workbench, while `$fileWatcher:event` accepts both
 *   that shape and Mountain's legacy `{ handle, kind, path }` payload; both
 *   map to `ExtHostFileSystemEventService.$onFileEvent`, with per-handle
 *   ignore flags and watcher/session state owned by Mountain's
 *   `FileWatcherProvider` and the vanilla ext-host `FileSystemWatcher`. The editor/selection/
 *   active-editor/tab family is implemented by `Protocol/EditorFlow`, which
 *   keeps one full-state mirror per `ReverseState` (documents, editors keyed
 *   by id with selections/options/visible ranges/diff info, visible editors,
 *   active editor, tab groups/tabs) and enforces the DocumentOpened ->
 *   EditorAttached -> Active -> PropertiesChanged -> EditorDetached
 *   transitions for both the vanilla `ExtHost*` names and the legacy aliases.
 *   `$provideTextDocumentContent`
 *   (and its vanilla `ExtHostDocumentContentProviders$provideTextDocumentContent`
 *   alias) requires the provider handle Mountain stores from
 *   `$registerTextContentProvider` and now sends from `OpenDocument`; only a
 *   legacy handle-less payload answers `Cocoon:Reverse:MissingHandle:*`.
 *   The debug configuration, adapter and DAP routes (vanilla
 *   `ExtHostDebugService$*` names plus their `ExtHostDebug$*` aliases) require
 *   Mountain's stored provider/factory/adapter handles (sent by
 *   `StartDebugging`/`SendCommand`/`StopDebugging`); they answer
 *   `MissingHandle` only when a sender omits them. `extensionHostMessage` and
 *   the reverse `extensionHostMessage` relay remain the only raw-frame paths.
 * - Extension pseudoterminal input/lifecycle state is per dispatcher: the
 *   reverse terminal mirror records ids from `$acceptTerminalOpened` and
 *   retires them on `$acceptTerminalClosed`/`$acceptTerminalProcessExit`, so
 *   `$acceptProcessInput`, `$acceptProcessResize`, `$acceptProcessShutdown`,
 *   `$acceptTerminalSelection`, `$acceptTerminalShellType`, `$activateLink` and
 *   the other id-targeted routes answer
 *   `Cocoon:Reverse:UnknownTerminalId:<method>` for never-opened or
 *   already-closed ids. The native PTY path (`localPty:input`/`localPty:resize`
 *   -> `TerminalProvider`) is not merged with this extension-PTY flow; Sky and
 *   Mountain must send the extension-terminal methods to Cocoon separately.
 *   The current Mountain `$acceptTerminalOpened` payload lacks
 *   `extHostTerminalId` and `Terminal.CreateTerminal` does not forward it, so
 *   custom-PTY terminal creation still depends on that sender update.
 * - Hosting is selected by `HostingPlan()` (`Configuration/Variants` row):
 *   `CocoonInProcess` runs this composition root; `CocoonChild` delegates to
 *   `RunChild` (or `RunStdio` when the transport is `Stdio`); `WebWorker` runs
 *   `RunWorker` (worker_threads Worker + MessagePort, requires
 *   `Transport.Mode === "MessagePort"`, else throws
 *   `Cocoon:Hosting:WebWorker:RequiresMessagePort:<name>`); `ServerChild` logs
 *   External and returns (the vanilla server owns the extension host); `None`
 *   logs and returns; `WASM`/unknown throw
 *   `Cocoon:Hosting:<Name>:Unsupported` before any socket.
 * - Transport is selected by `TransportPlan()`/`SocketSource()`
 *   (`Protocol/Socket`): `Pipe`/`Bridge` listen on
 *   `LAND_EXTHOST_SOCKET`/`PipePath()`; `InheritedSocket` wraps the inherited
 *   `LAND_EXTHOST_FD`/`VSCODE_EXTHOST_FD` as a connected socket with no
 *   listener; `MessagePort` requires WebWorker hosting (`Cocoon:Transport:
 *   MessagePort:IncompatibleHosting:CocoonInProcess` otherwise); `Stdio` runs
 *   the stdio-framed child (`RunStdio`).
 * - Initializes an empty workspace (`null`) and empty configuration scopes; `autoStart` is false.
 * - Does not sandbox the extension host: it inherits `process.env` plus `LAND_*`/`VSCODE_*` values.
 */

import path from "node:path";

import { pathToFileURL } from "node:url";

import { RegisterBridge } from "../../../Bridge/MainContext.js";

import {
	Register as RegisterDebug,
	Start as StartDebug,
} from "../../../Hooks/Debug.js";

import { LogEvent as TelemetryLogEvent } from "../../../Hooks/Telemetry.js";

import { Drive } from "../../../Protocol/Drive.js";

import {
	BuildInitData,
	VerifyCommit,
	VerifyPackaging,
} from "../../../Protocol/InitData.js";

import {
	NewLedger,
	Snapshot,
	type Ledger,
} from "../../../Protocol/MainContext.js";

import {
	CreateReverse,
	type ReverseDispatcher,
} from "../../../Protocol/Reverse.js";

import { ResolveOut } from "../../../Protocol/Rest.js";

import {
	AttachExtHost,
	DecodeExtensionHostMessage,
	DetachExtHost,
	ExtensionHostMessageMethod,
	GrpcError,
	GrpcStatus,
	SendToExtHost,
	SetMountainHandlers,
	Start as StartServer,
	Stop as StopServer,
} from "../../../Protocol/Server.js";

import {
	Inherited,
	Listen,
	SocketSource,
	TransportPlan,
} from "../../../Protocol/Socket.js";

import { RunChild } from "./Child.js";

import { HostingPlan } from "./Hosting.js";

import { RunPort } from "./Port.js";

import { RunStdio } from "./Stdio.js";

import { RunWorker } from "./Worker.js";

function RegisterMainHandlers(
	RPC: any,

	MainContext: any,

	Ledger: Ledger,
): void {

	RegisterBridge(
		RPC,

		MainContext,

		Ledger,

		undefined,

		(Surface, Method, Args) => TelemetryLogEvent(Surface, Method, Args),
	);
}

async function Load(Out: string, Relative: string): Promise<any> {

	return import(pathToFileURL(path.join(Out, Relative)).href);
}

await (async (): Promise<void> => {
	const Out = ResolveOut();

	const Hosting = HostingPlan();

	if (Hosting.Mode === "Unsupported") {
		throw new Error(`Cocoon:Hosting:${Hosting.Name}:Unsupported`);
	}

	if (Hosting.Mode === "External" || Hosting.Mode === "None") {
		console.log(`[cocoon] hosting ${Hosting.Name}: ${Hosting.Reason}`);

		return;
	}

	const InitData = BuildInitData(Out);

	VerifyCommit(InitData, Out);

	VerifyPackaging(Out);

	const Ledger = NewLedger();

	RegisterDebug({
		Health: () => ({ MainContext: Snapshot(Ledger) }),
	});

	StartDebug();

	const Transport = TransportPlan();

	let Reverse: ReverseDispatcher | undefined;

	const StartHost = (
		RPC: any,

		MainContext: any,

		ExtHostContext: any,
	): void => {
		RegisterMainHandlers(RPC, MainContext, Ledger);

		try {
			Reverse = CreateReverse(RPC, ExtHostContext);
		} catch (Error) {
			console.error("[cocoon] failed to install reverse bridge:", Error);
		}

		Drive(RPC, ExtHostContext, InitData).catch((Error) => {
			console.error(
				"[cocoon] failed to drive extension host:",

				Error,
			);
		});
	};

	const WireExit = (Cleanup: () => void): void => {
		process.on("SIGTERM", () => {
			Cleanup();

			process.exit(0);
		});

		process.on("SIGINT", () => {
			Cleanup();

			process.exit(0);
		});

		const ExitAfter = process.env["LAND_SHIM_EXIT_AFTER_MS"];

		if (ExitAfter) {
			setTimeout(() => {
				Cleanup();

				process.stdout.write("", () => process.exit(0));
			}, Number(ExitAfter));
		}
	};

	if (Hosting.Mode === "Child" && Transport.Mode !== "Stdio") {
		await RunChild(Out);

		return;
	}

	if (Hosting.Mode === "Worker") {
		if (Transport.Mode !== "MessagePort") {
			throw new Error(
				`Cocoon:Hosting:WebWorker:RequiresMessagePort:${Transport.Name}`,
			);
		}

		WireExit(
			await RunWorker({
				InitData,

				Load,

				Out,

				Start: StartHost,
			}),
		);

		return;
	}

	if (Transport.Mode === "Stdio") {
		WireExit(
			await RunStdio({
				InitData,

				Load,

				Out,

				Start: StartHost,
			}),
		);

		return;
	}

	if (Transport.Mode === "MessagePort") {
		throw new Error(
			`Cocoon:Transport:MessagePort:IncompatibleHosting:${Hosting.Name}`,
		);
	}

	const Source = SocketSource();

	const HandleConnection = async (Socket: any): Promise<void> => {
		const { PersistentProtocol, BufferedEmitter } = await Load(
			Out,

			"vs/base/parts/ipc/common/ipc.net.js",
		);

		const { NodeSocket } = await Load(
			Out,

			"vs/base/parts/ipc/node/ipc.net.js",
		);

		const { VSBuffer } = await Load(Out, "vs/base/common/buffer.js");

		const Protocol = new PersistentProtocol({
			socket: new NodeSocket(Socket, "renderer"),
		});

		Protocol.sendResume();

		const OnMessage = new BufferedEmitter();

		Protocol.onMessage((Message: any) => OnMessage.fire(Message));

		const Sink = {
			OnData: (Next: (Bytes: Uint8Array) => void): void => {
				Protocol.onMessage((Message: any) => {
					try {
						Next(Message.buffer);
					} catch (Error) {
						console.error(
							"[cocoon] ext-host sink listener failed:",

							Error,
						);
					}
				});
			},

			Send: (Bytes: Uint8Array): void => {
				Protocol.send(VSBuffer.wrap(Bytes));
			},
		};

		AttachExtHost(Sink);

		SetMountainHandlers({
			Notification: async (Method: string, Parameters: string) => {
				if (Method === ExtensionHostMessageMethod) {
					const Bytes = DecodeExtensionHostMessage(Parameters);

					if (!SendToExtHost(Bytes)) {
						throw new GrpcError(
							GrpcStatus.Unavailable,

							"Cocoon:Server:ExtHost:Unavailable",
						);
					}

					return;
				}

				const Dispatcher = Reverse;

				if (!Dispatcher) {
					throw new GrpcError(
						GrpcStatus.Unimplemented,

						`Cocoon:Server:UnmappedNotification:${Method}`,
					);
				}

				await Dispatcher.Notification(Method, Parameters);
			},

			Request: async (Method: string, Parameters: string) => {
				const Dispatcher = Reverse;

				if (!Dispatcher) {
					throw new GrpcError(
						GrpcStatus.Unimplemented,

						`Cocoon:Server:UnmappedRequest:${Method}`,
					);
				}

				return Dispatcher.Request(Method, Parameters);
			},
		});

		await RunPort({
			InitData,

			Load,

			Out,

			Port: {
				Close: () => {
					DetachExtHost(Sink);

					try {
						Protocol.dispose?.();
					} catch {}

					try {
						Socket.destroy();
					} catch {}
				},

				Send: (Bytes) => {
					Protocol.send(VSBuffer.wrap(Bytes));
				},

				onMessage: (Next) => {
					OnMessage.event((Message: any) => Next(Message.buffer));
				},
			},

			Start: StartHost,
		});
	};

	let Cleanup: () => void;

	let Pipe: string | undefined;

	if (Source.Mode === "Listen") {
		Pipe = Source.Pipe;

		const Listener = await Listen(Pipe);

		const ListenerCleanup = Listener.Cleanup;

		try {
			StartServer();
		} catch (Error) {
			console.error("[cocoon] failed to start gRPC server:", Error);
		}

		Cleanup = () => {
			void StopServer();

			ListenerCleanup();
		};

		process.on("SIGTERM", () => {
			Cleanup();

			process.exit(0);
		});

		process.on("SIGINT", () => {
			Cleanup();

			process.exit(0);
		});

		Listener.OnConnection(HandleConnection);
	} else {
		const Socket = Inherited(Source.Fd);

		Cleanup = () => {
			try {
				Socket.destroy();
			} catch {}
		};

		process.on("SIGTERM", () => {
			Cleanup();

			process.exit(0);
		});

		process.on("SIGINT", () => {
			Cleanup();

			process.exit(0);
		});

		Socket.on("error", (Error: Error) => {
			console.error("[cocoon] inherited socket error:", Error);
		});

		await HandleConnection(Socket);
	}

	const ExitAfter = process.env["LAND_SHIM_EXIT_AFTER_MS"];

	if (ExitAfter) {
		setTimeout(() => {
			Cleanup();

			process.stdout.write("", () => process.exit(0));
		}, Number(ExitAfter));
	}

	// Single-process host: the same process that owns the IPC listener imports
	// the vanilla extension host, which connects back to `Pipe`. No child spawn
	// and no parent/child relay.
	process.env["LAND_VSCODE_OUT"] = Out;

	if (Pipe) process.env["VSCODE_EXTHOST_IPC_HOOK"] = Pipe;

	process.env["VSCODE_PARENT_PID"] = String(process.pid);

	(globalThis as any)._VSCODE_FILE_ROOT = Out;

	await import(
		pathToFileURL(
			path.join(
				Out,

				"vs/workbench/api/node/extensionHostProcess.js",
			),
		).href
	);
})();
