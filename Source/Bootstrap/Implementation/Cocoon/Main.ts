/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Main.ts: sidecar shim that hosts the vanilla VS Code extension host.
 *
 * @module Bootstrap/Cocoon/Main
 *
 * ## Contract
 *
 * - `ResolveOut() -> string`: picks the first candidate containing `vs/workbench/api/node/extensionHostProcess.js` from `LAND_VSCODE_OUT`, `@codeeditorland/rest`, and relative paths; throws otherwise.
 * - `BuildInitData(Out) -> object`: reads `LAND_INIT_DATA_FILE` when that file exists, else scans extensions (`LAND_EXTENSION_DIRS`), creates storage/log dirs, and returns the init-data payload.
 * - `RunParent() -> Promise<void>`: listens on a named pipe/socket, spawns this script with `--child`, relays child output, performs the Ready/Initialized/RPC handshake, registers `MainContext` handlers, and drives the workspace, configuration, and extension services.
 * - Child mode (`LAND_EXTHOST_CHILD=1`) MUST set `_VSCODE_FILE_ROOT` and import `extensionHostProcess.js` instead of running the parent.
 * - `MUST` forward `SIGINT`/`SIGTERM` into `Cleanup()` (destroy sockets, kill child, close server, remove socket file) and exit 0; when the child exits, the parent MUST set `process.exitCode` to the child's code unless `LAND_SHIM_EXIT_AFTER_MS` is set.
 * - Refuses a missing Rest output when no candidate holds the extension-host entry (mechanism: `throw new Error` in `ResolveOut`).
 *
 * ## Limits
 *
 * - Does not restart the child if it exits; the parent only cleans up and reports the code.
 * - `MainContext` handlers are stubs: `$getInitialState` reports active and focused, `$getTools`/`$getCommands` return `[]`, `$getExtension` returns `null`, `$asBrowserUri` echoes its argument, `$logExtensionHostMessage` prints to the console, and other methods resolve `undefined`.
 * - Initializes an empty workspace (`null`) and empty configuration scopes; `autoStart` is false.
 * - Does not sandbox the child: it inherits `process.env` plus `LAND_*`/`VSCODE_*` values.
 */

import { spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import { createRequire } from "node:module";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const Here = path.dirname(fileURLToPath(import.meta.url));

const ScriptPath = fileURLToPath(import.meta.url);

const ChildMode = process.env["LAND_EXTHOST_CHILD"] === "1";

function ResolveOut(): string {
	const Candidates: string[] = [];

	if (process.env["LAND_VSCODE_OUT"]) {
		Candidates.push(process.env["LAND_VSCODE_OUT"]);
	}

	// The workspace package is the normal resolution: `@codeeditorland/rest`
	// is a Cocoon dependency and its compiled tree lives under `Target/`.
	try {
		const Require = createRequire(import.meta.url);

		const RestRoot = path.dirname(
			Require.resolve("@codeeditorland/rest/package.json"),
		);

		Candidates.push(path.join(RestRoot, "Target/Microsoft/VSCode/out"));
	} catch {}

	Candidates.push(
		path.resolve(process.cwd(), "Rest/Target/Microsoft/VSCode/out"),

		path.resolve(process.cwd(), "../Rest/Target/Microsoft/VSCode/out"),

		path.resolve(process.cwd(), "Static/Application"),

		path.resolve(Here, "../../../../../Rest/Target/Microsoft/VSCode/out"),

		path.resolve(Here, "../../../../Rest/Target/Microsoft/VSCode/out"),

		path.resolve(Here, "../../../../../Static/Application"),
	);

	for (const Candidate of Candidates) {
		if (
			fs.existsSync(
				path.join(
					Candidate,

					"vs/workbench/api/node/extensionHostProcess.js",
				),
			)
		) {
			return Candidate;
		}
	}

	throw new Error(
		`Rest output not found; set LAND_VSCODE_OUT. Tried:\n${Candidates.join("\n")}`,
	);
}

function Uri(Value: string): Record<string, string> {
	return {
		authority: "",

		fragment: "",

		path: Value,

		query: "",

		scheme: "file",
	};
}

function ReadJSON(File: string): any {
	try {
		return JSON.parse(fs.readFileSync(File, "utf8"));
	} catch {
		return undefined;
	}
}

function ResolveProduct(Out: string): any {
	for (const Candidate of [
		path.join(Out, "product.json"),

		path.resolve(Out, "../product.json"),

		path.resolve(Out, "../../product.json"),
	]) {
		const Parsed = ReadJSON(Candidate);

		if (Parsed) return Parsed;
	}

	return {};
}

function ResolveExtensionsRoot(Out: string): string {
	const Direct = path.join(Out, "extensions");

	if (fs.existsSync(Direct)) return Direct;

	return path.resolve(Out, "../extensions");
}

function ScanExtensions(Out: string): {
	all: any[];

	activationEvents: Record<string, string[]>;

	my: any[];
} {
	const Root = ResolveExtensionsRoot(Out);

	const Roots = (process.env["LAND_EXTENSION_DIRS"] ?? Root)
		.split(",")
		.map((Each) => Each.trim())
		.filter((Each) => Each.length > 0);

	const All: any[] = [];

	const ActivationEvents: Record<string, string[]> = {};

	for (const ExtensionRoot of Roots) {
		if (!fs.existsSync(ExtensionRoot)) continue;

		let Entries: fs.Dirent[];

		try {
			Entries = fs.readdirSync(ExtensionRoot, { withFileTypes: true });
		} catch {
			continue;
		}

		// A configured root may itself be an extension directory.
		const SelfManifest = ReadJSON(path.join(ExtensionRoot, "package.json"));

		const Directories = SelfManifest
			? [path.basename(ExtensionRoot)]
			: Entries.filter((Entry) => Entry.isDirectory()).map(
					(Entry) => Entry.name,
				);

		const Base = SelfManifest ? path.dirname(ExtensionRoot) : ExtensionRoot;

		for (const DirectoryName of Directories) {
			const Directory = path.join(Base, DirectoryName);

			const Manifest = ReadJSON(path.join(Directory, "package.json"));

			if (
				!Manifest ||
				!Manifest.name ||
				!Manifest.publisher ||
				!Manifest.version
			) {
				continue;
			}

			const ID = `${Manifest.publisher}.${Manifest.name}`;

			const Identifier = { _lower: ID.toLowerCase(), value: ID };

			const Events: string[] = Array.isArray(Manifest.activationEvents)
				? Manifest.activationEvents
				: [];

			All.push({
				activationEvents: Events,
				browser: Manifest.browser,
				contributes: Manifest.contributes ?? {},
				description: Manifest.description ?? "",
				displayName: Manifest.displayName ?? Manifest.name,
				enabledApiProposals: Manifest.enabledApiProposals,
				engines: Manifest.engines ?? { vscode: "*" },
				extensionDependencies: Manifest.extensionDependencies,
				extensionLocation: Uri(Directory),
				extensionPack: Manifest.extensionPack,
				identifier: Identifier,
				isBuiltin: true,
				isUserBuiltin: false,
				main: Manifest.main,
				name: Manifest.name,
				preview: Manifest.preview ?? false,
				publisher: Manifest.publisher,
				version: Manifest.version,
			});

			ActivationEvents[ID.toLowerCase()] = Events;
		}
	}

	return {
		activationEvents: ActivationEvents,

		all: All,

		my: All.map((Each) => Each.identifier),
	};
}

function BuildInitData(Out: string): any {
	const File = process.env["LAND_INIT_DATA_FILE"];

	if (File && fs.existsSync(File)) {
		return ReadJSON(File);
	}

	const Product = ResolveProduct(Out);

	const Extensions = ScanExtensions(Out);

	const StorageRoot =
		process.env["LAND_STORAGE_HOME"] ??
		path.join(os.tmpdir(), "land-exthost-storage");

	const LogsRoot =
		process.env["LAND_LOGS_DIR"] ??
		path.join(os.tmpdir(), "land-exthost-logs");

	fs.mkdirSync(path.join(StorageRoot, "globalStorage"), { recursive: true });

	fs.mkdirSync(path.join(StorageRoot, "workspaceStorage"), {
		recursive: true,
	});

	fs.mkdirSync(LogsRoot, { recursive: true });

	return {
		autoStart: false,

		commit: Product.commit ?? process.env["ProductCommit"] ?? "dev",

		consoleForward: { includeStack: false, logNative: false },

		environment: {
			appHost: "desktop",

			appLanguage: "en",

			appName: Product.nameLong ?? Product.nameShort ?? "Land",

			appRoot: Uri(path.resolve(Out, "..")),

			appUriScheme: Product.urlProtocol ?? "land",

			globalStorageHome: Uri(path.join(StorageRoot, "globalStorage")),

			isExtensionDevelopmentDebug: false,

			isExtensionTelemetryLoggingOnly: true,

			useHostProxy: false,

			workspaceStorageHome: Uri(
				path.join(StorageRoot, "workspaceStorage"),
			),
		},

		extensions: {
			activationEvents: Extensions.activationEvents,

			allExtensions: Extensions.all,

			myExtensions: Extensions.my,

			versionId: 1,
		},

		logLevel: 3,

		loggers: [],

		logsLocation: Uri(LogsRoot),

		parentPid: process.pid,

		quality: Product.quality ?? process.env["ProductQuality"] ?? "stable",

		remote: { authority: undefined, connectionData: null, isRemote: false },

		telemetryInfo: {
			devDeviceId: "land-dev-device",

			firstSessionDate: new Date().toISOString(),

			machineId: "land-machine",

			msftInternal: false,

			sessionId: crypto.randomUUID(),

			sqmId: "land-sqm",
		},

		uiKind: 1,

		version: Product.version ?? process.env["ProductVersion"] ?? "1.118.0",

		workspace: null,
	};
}

function RegisterMainHandlers(RPC: any, MainContext: any): void {
	for (const [Name, Identifier] of Object.entries(MainContext)) {
		const Handler = new Proxy(
			{},

			{
				get(_Target, Property) {
					if (Property === "then" || typeof Property !== "string") {
						return undefined;
					}

					return (...Arguments: any[]) => {
						switch (Property) {
							case "$getInitialState":
								return Promise.resolve({
									isActive: true,
									isFocused: true,
								});

							case "$getTools":
								return Promise.resolve([]);

							case "$getCommands":
								return Promise.resolve([]);

							case "$getExtension":
								return Promise.resolve(null);

							case "$asBrowserUri":
								return Promise.resolve(Arguments[0]);

							case "$logExtensionHostMessage": {
								try {
									const Message = Arguments[0];

									console.log(
										"[exthost:console]",

										typeof Message === "object" &&
											Message !== null
											? JSON.stringify(
													Message.arguments ??
														Message,
												)
											: Message,
									);
								} catch {}

								return undefined;
							}

							default:
								return Promise.resolve(undefined);
						}
					};
				},
			},
		);

		RPC.set(Identifier, Handler);
	}
}

async function Load(Out: string, Relative: string): Promise<any> {
	return import(pathToFileURL(path.join(Out, Relative)).href);
}

async function Drive(
	RPC: any,

	ExtHostContext: any,

	InitData: any,
): Promise<void> {
	await new Promise((Resolve) => setTimeout(Resolve, 300));

	const Workspace = RPC.getProxy(ExtHostContext.ExtHostWorkspace);

	const Configuration = RPC.getProxy(ExtHostContext.ExtHostConfiguration);

	const ExtensionService = RPC.getProxy(
		ExtHostContext.ExtHostExtensionService,
	);

	const Empty = { contents: {}, keys: [], overrides: [] };

	Workspace.$initializeWorkspace(null, 1, true);

	Configuration.$initializeConfiguration({
		application: Empty,
		configurationScopes: [],
		defaults: Empty,
		folders: [],
		policy: Empty,
		userLocal: Empty,
		userRemote: Empty,
		workspace: Empty,
	});

	await ExtensionService.$startExtensionHost({
		addActivationEvents: InitData.extensions.activationEvents ?? {},
		myToAdd: InitData.extensions.myExtensions ?? [],
		myToRemove: [],
		toAdd: InitData.extensions.allExtensions ?? [],
		toRemove: [],
		versionId: InitData.extensions.versionId ?? 1,
	});

	const Event = process.env["LAND_ACTIVATE_EVENT"] ?? "*";

	if (Event.length > 0) {
		await ExtensionService.$activateByEvent(Event, 0);
	}

	console.log("[cocoon] vanilla extension host started");
}

async function RunParent(): Promise<void> {
	const Out = ResolveOut();

	const Tree = path.resolve(Out, "..");

	const InitData = BuildInitData(Out);

	const Pipe =
		process.platform === "win32"
			? `\\\\.\\pipe\\land-exthost-${crypto.randomUUID()}`
			: path.join(
					os.tmpdir(),

					`land-exthost-${crypto.randomUUID()}.sock`,
				);

	const Server = net.createServer();

	await new Promise<void>((Resolve, Reject) => {
		Server.once("error", Reject);

		Server.listen(Pipe, Resolve);
	});

	const Child = spawn(process.execPath, [ScriptPath, "--child"], {
		cwd: Tree,
		env: {
			...process.env,
			LAND_EXTHOST_CHILD: "1",
			LAND_VSCODE_OUT: Out,
			VSCODE_EXTHOST_IPC_HOOK: Pipe,
			VSCODE_PARENT_PID: String(process.pid),
		},
		stdio: ["ignore", "pipe", "pipe"],
	});

	Child.stdout?.on("data", (Data) =>
		process.stdout.write(`[exthost] ${Data}`),
	);

	Child.stderr?.on("data", (Data) =>
		process.stderr.write(`[exthost:err] ${Data}`),
	);

	let Closing = false;

	const Sockets = new Set<net.Socket>();

	const Cleanup = () => {
		if (Closing) return;

		Closing = true;

		for (const Socket of Sockets) {
			try {
				Socket.destroy();
			} catch {}
		}

		Sockets.clear();

		try {
			Child.kill("SIGTERM");
		} catch {}

		try {
			Server.close();
		} catch {}

		try {
			fs.rmSync(Pipe, { force: true });
		} catch {}
	};

	Child.on("exit", (Code, Signal) => {
		console.error(
			`[cocoon] extension host exited code=${Code} signal=${Signal}`,
		);

		Cleanup();

		if (!process.env["LAND_SHIM_EXIT_AFTER_MS"]) {
			process.exitCode = Code ?? 1;
		}
	});

	process.on("SIGTERM", () => {
		Cleanup();

		process.exit(0);
	});

	process.on("SIGINT", () => {
		Cleanup();

		process.exit(0);
	});

	Server.on("connection", async (Socket) => {
		Sockets.add(Socket);

		Socket.on("close", () => Sockets.delete(Socket));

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

		let Phase = "wait-ready";

		OnMessage.event((Message: any) => {
			if (
				Phase === "wait-ready" &&
				isMessageOfType(Message, MessageType.Ready)
			) {
				Phase = "wait-initialized";

				Protocol.send(VSBuffer.fromString(JSON.stringify(InitData)));
			} else if (
				Phase === "wait-initialized" &&
				isMessageOfType(Message, MessageType.Initialized)
			) {
				Phase = "rpc";

				const RPC = new RPCProtocol(MessagePassing, null);

				RegisterMainHandlers(RPC, MainContext);

				Drive(RPC, ExtHostContext, InitData).catch((Error) => {
					console.error(
						"[cocoon] failed to drive extension host:",

						Error,
					);
				});
			}
		});
	});

	const ExitAfter = process.env["LAND_SHIM_EXIT_AFTER_MS"];

	if (ExitAfter) {
		setTimeout(() => {
			Cleanup();

			process.stdout.write("", () => process.exit(0));
		}, Number(ExitAfter));
	}
}

if (ChildMode) {
	const Out = ResolveOut();

	(globalThis as any)._VSCODE_FILE_ROOT = Out;

	await import(
		pathToFileURL(
			path.join(
				Out,

				"vs/workbench/api/node/extensionHostProcess.js",
			),
		).href
	);
} else {
	await RunParent();
}
