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
 *   `Protocol/Handshake` (`CreateHandshake`), `Protocol/MainContext`
 *   (`NewLedger`, `Snapshot`), `Bridge/MainContext` (`RegisterBridge`),
 *   `Protocol/Drive` (`Drive`), `Hooks/Debug` (`Register`, `Start`),
 *   `Bootstrap/Cocoon/Hosting` (`HostingPlan`), `Bootstrap/Cocoon/Child`
 *   (`RunChild`), `Bootstrap/Cocoon/Worker` (`RunWorker`),
 *   `Bootstrap/Cocoon/Stdio` (`RunStdio`) and wires `/health`
 *   `bridge.MainContext`.
 * - `RunParent() -> Promise<void>`: listens on a named pipe/socket, imports the vanilla extension host in-process (no child spawn), runs the Ready/Initialized/RPC handshake, registers `MainContext` handlers, and drives the workspace, configuration, and extension services.
 * - Single process: the same process that owns the IPC listener sets `_VSCODE_FILE_ROOT` and imports `extensionHostProcess.js`; there is no `--child` respawn.
 * - `MUST` forward `SIGINT`/`SIGTERM` into the listener `Cleanup()` (destroy sockets, close server, remove socket file) and exit 0.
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
 * - Hosting is selected by `HostingPlan()` (`Configuration/Variants` row):
 *   `CocoonInProcess` runs this composition root; `CocoonChild` delegates to
 *   `RunChild` (or `RunStdio` when the transport is `Stdio`); `WebWorker` runs
 *   `RunWorker` (worker_threads Worker + MessagePort, requires
 *   `Transport.Mode === "MessagePort"`, else throws
 *   `Cocoon:Hosting:WebWorker:RequiresMessagePort:<name>`); `ServerChild` logs
 *   External and returns (the vanilla server owns the extension host); `None`
 *   logs and returns; `Wasm`/unknown throw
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
import {
	Active as TelemetryActive,
	Span as TelemetrySpan,
} from "../../../Hooks/Telemetry.js";
import { Drive } from "../../../Protocol/Drive.js";
import { CreateHandshake } from "../../../Protocol/Handshake.js";
import { BuildInitData } from "../../../Protocol/InitData.js";
import {
	NewLedger,
	Snapshot,
	type Ledger,
} from "../../../Protocol/MainContext.js";
import { ResolveOut } from "../../../Protocol/Rest.js";
import {
	Inherited,
	Listen,
	SocketSource,
	TransportPlan,
} from "../../../Protocol/Socket.js";
import { RunChild } from "./Child.js";
import { HostingPlan } from "./Hosting.js";
import { RunStdio } from "./Stdio.js";
import { RunWorker } from "./Worker.js";

function RegisterMainHandlers(
	RPC: any,

	MainContext: any,

	Ledger: Ledger,
): void {
	RegisterBridge(RPC, MainContext, Ledger, undefined, (Surface, Method, Args) => {
		if (!TelemetryActive()) return;

		const Now = BigInt(Date.now());

		TelemetrySpan(`${Surface}/${Method}`, Now, Now, [
			["args", String(Args.length)],
		]);
	});
}

async function Load(Out: string, Relative: string): Promise<any> {
	return import(pathToFileURL(path.join(Out, Relative)).href);
}

async function RunParent(): Promise<void> {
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

	const Ledger = NewLedger();

	RegisterDebug({
		Health: () => ({ MainContext: Snapshot(Ledger) }),
	});

	StartDebug();

	const Transport = TransportPlan();

	const StartRpc = (
		RPC: any,

		MainContext: any,

		ExtHostContext: any,
	): void => {
		RegisterMainHandlers(RPC, MainContext, Ledger);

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

		const Stop = await RunWorker({
			InitData,

			Load,

			Out,

			Start: StartRpc,
		});

		WireExit(Stop);

		return;
	}

	if (Transport.Mode === "Stdio") {
		const Stop = await RunStdio({
			InitData,

			Load,

			Out,

			Start: StartRpc,
		});

		WireExit(Stop);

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

		const { RPCProtocol } = await Load(
			Out,

			"vs/workbench/services/extensions/common/rpcProtocol.js",
		);

		const { MainContext, ExtHostContext } = await Load(
			Out,

			"vs/workbench/api/common/extHost.protocol.js",
		);

		const { MessageType, isMessageOfType } = await Load(
			Out,

			"vs/workbench/services/extensions/common/extensionHostProtocol.js",
		);

		const Protocol = new PersistentProtocol({
			socket: new NodeSocket(Socket, "renderer"),
		});

		Protocol.sendResume();

		const OnMessage = new BufferedEmitter();

		Protocol.onMessage((Message: any) => OnMessage.fire(Message));

		const MessagePassing = {
			drain: () => Protocol.drain?.(),

			onMessage: OnMessage.event,

			send: (Message: any) => Protocol.send(Message),
		};

		const Handshake = CreateHandshake({
			IsInitialized: (Message) =>
				isMessageOfType(Message, MessageType.Initialized),

			IsReady: (Message) => isMessageOfType(Message, MessageType.Ready),

			SendInitData: () =>
				Protocol.send(VSBuffer.fromString(JSON.stringify(InitData))),

			StartRpc: () => {
				const RPC = new RPCProtocol(MessagePassing, null);

				RegisterMainHandlers(RPC, MainContext, Ledger);

				Drive(RPC, ExtHostContext, InitData).catch((Error) => {
					console.error(
						"[cocoon] failed to drive extension host:",

						Error,
					);
				});
			},
		});

		OnMessage.event((Message: any) => Handshake.OnMessage(Message));
	};

	let Cleanup: () => void;

	let Pipe: string | undefined;

	if (Source.Mode === "Listen") {
		Pipe = Source.Pipe;

		const Listener = await Listen(Pipe);

		Cleanup = Listener.Cleanup;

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
}

await RunParent();