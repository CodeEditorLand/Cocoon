/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Stdio.ts: stdio-framed child hosting.
 *
 * @module Bootstrap/Cocoon/Stdio
 *
 * ## Contract
 *
 * - `StdioChildSource() -> string`: inline ESM child bootstrap that
 *   - sets `VSCODE_WILL_SEND_MESSAGE_PORT=1` and `_VSCODE_FILE_ROOT` from
 *     `LAND_VSCODE_OUT`;
 *   - installs `process.parentPort` delivering one fake port whose
 *     `on("message")` emits `{ data }` from 4-byte big-endian length-prefixed
 *     frames on stdin and whose `postMessage(bytes)` writes the same framing to
 *     the real stdout (logs are redirected to stderr so framing stays clean);
 *   - imports `vs/workbench/api/node/extensionHostProcess.js` from `Out`.
 * - `RunStdio({ Out, InitData, Load, Start }) -> Promise<() => void>`: spawns
 *   `node --input-type=module -e <StdioChildSource()>` with `stdio:
 *   ["pipe","pipe","inherit"]`, frames child stdout into `onMessage` and frames
 *   `Send` into child stdin, runs `RunPort`, and returns cleanup that ends child
 *   stdin and waits up to `Lifecycle.TerminationBudgetMs` for exit before
 *   SIGKILL (timer unref'd, cleared on exit).
 * - Spawn/exit/stdin/stdout errors are logged without escaping as uncaught
 *   events; child exit or spawn error closes the parent port and notifies
 *   `RunPort` through `onClose`.
 * - `MUST` use 4-byte big-endian length prefixes on both directions and keep
 *   stdout frame-only in the child.
 *
 * ## Limits
 *
 * - Spawns one child process per host; no reconnect/back-pressure.
 * - Child logs go to inherited stderr; stdout is reserved for frames.
 */

import { spawn } from "node:child_process";

import { ExitCodeName, TerminateChild } from "./Lifecycle.js";

import { ProtocolEnvironment, RunPort, type MessagePortLike } from "./Port.js";

/** Options for the stdio hosting path. */
export interface StdioRunOptions {

	readonly Out: string;

	readonly InitData: any;

	readonly Load: (Out: string, Relative: string) => Promise<any>;

	readonly Start: (RPC: any, MainContext: any, ExtHostContext: any) => void;

	/** Handshake timeout in ms; `0` disables (default `DefaultHandshakeTimeoutMs`). */
	readonly TimeoutMs?: number;
}

/** Inline child bootstrap source (ESM) implementing stdio MessagePort framing. */
export function StdioChildSource(): string {

	return `import path from "node:path";
import { pathToFileURL } from "node:url";

const Out = process.env["LAND_VSCODE_OUT"];

process.env["${ProtocolEnvironment.WillSendMessagePort}"] = "${ProtocolEnvironment.Enabled}";
globalThis._VSCODE_FILE_ROOT = Out;

const WriteFrame = process.stdout.write.bind(process.stdout);

process.stdout.write = (Chunk, ...Rest) =>
	process.stderr.write(Chunk, ...Rest);

const Pending = [];
let BufferBytes = Buffer.alloc(0);

process.stdin.on("data", (Chunk) => {
	BufferBytes = Buffer.concat([BufferBytes, Chunk]);
	while (BufferBytes.length >= 4) {
		const Length = BufferBytes.readUInt32BE(0);
		if (BufferBytes.length < 4 + Length) break;
		const Payload = BufferBytes.subarray(4, 4 + Length);
		BufferBytes = BufferBytes.subarray(4 + Length);
		for (const Fn of Pending) Fn({ data: new Uint8Array(Payload) });
	}
});
process.stdin.on("end", () => process.exit(0));
process.stdin.resume();

const ParentPid = Number(process.env["VSCODE_PARENT_PID"] ?? "0");
if (ParentPid > 0) {
	setInterval(() => {
		try {
			process.kill(ParentPid, 0);
		} catch {
			process.exit(0);
		}
	}, 1000).unref();
}

const Port = {
	on(Event, Callback) {
		if (Event === "message") Pending.push(Callback);
	},
	postMessage(Value) {
		const Bytes = Buffer.from(Value);
		const Header = Buffer.alloc(4);
		Header.writeUInt32BE(Bytes.length, 0);
		WriteFrame(Buffer.concat([Header, Bytes]));
	},
	start() {},
};

process.parentPort = {
	on(Event, Fn) {
		if (Event === "message") Fn({ ports: [Port] });
	},
};

await import(pathToFileURL(path.join(Out, "vs/workbench/api/node/extensionHostProcess.js")).href);
`;
}

/** Spawns the extension-host child and runs the handshake over stdio framing. */
export async function RunStdio(Options: StdioRunOptions): Promise<() => void> {

	const Child = spawn(
		process.execPath,

		["--input-type=module", "-e", StdioChildSource()],

		{
			env: {
				...process.env,

				LAND_VSCODE_OUT: Options.Out,

				VSCODE_PARENT_PID: String(process.pid),

				[ProtocolEnvironment.WillSendMessagePort]:
					ProtocolEnvironment.Enabled,
			},

			stdio: ["pipe", "pipe", "inherit"],
		},
	);

	const Pending: Array<(Bytes: Uint8Array) => void> = [];

	const CloseListeners = new Set<() => void>();

	let PortClosed = false;

	const NotifyClosed = (): void => {
		if (PortClosed) return;

		PortClosed = true;

		for (const Listener of CloseListeners) {
			try {
				Listener();
			} catch (Error) {
				console.error("[cocoon] stdio close listener failed:", Error);
			}
		}

		CloseListeners.clear();
	};

	let BufferBytes = Buffer.alloc(0);

	Child.stdout.on("data", (Chunk: Buffer) => {
		BufferBytes = Buffer.concat([BufferBytes, Chunk]);

		while (BufferBytes.length >= 4) {
			const Length = BufferBytes.readUInt32BE(0);

			if (BufferBytes.length < 4 + Length) break;

			const Payload = BufferBytes.subarray(4, 4 + Length);

			BufferBytes = BufferBytes.subarray(4 + Length);

			for (const Fn of Pending) Fn(new Uint8Array(Payload));
		}
	});

	Child.on("error", (Error: Error) => {
		console.error("[cocoon] stdio hosting error:", Error);

		NotifyClosed();
	});

	Child.on("exit", (Code: number | null) => {
		if (Code !== null && Code !== 0) {
			console.error(
				`[cocoon] stdio hosting exited with code ${Code} (${ExitCodeName(Code)})`,
			);
		}

		NotifyClosed();
	});

	Child.stdin.on("error", (Error: Error) => {
		console.error("[cocoon] stdio stdin error:", Error);
	});

	Child.stdout.on("error", (Error: Error) => {
		console.error("[cocoon] stdio stdout error:", Error);
	});

	const Port: MessagePortLike = {
		Close: () => {
			try {
				Child.stdin.end();
			} catch {}

			TerminateChild(Child);

			NotifyClosed();
		},

		Send: (Bytes) => {
			const Header = Buffer.alloc(4);

			Header.writeUInt32BE(Bytes.length, 0);

			try {
				Child.stdin.write(Buffer.concat([Header, Buffer.from(Bytes)]));
			} catch (Error) {
				console.error("[cocoon] stdio write failed:", Error);
			}
		},

		onClose: (Next) => {
			if (PortClosed) {
				Next();

				return;
			}

			CloseListeners.add(Next);
		},

		onMessage: (Next) => {
			Pending.push(Next);
		},
	};

	return RunPort({ ...Options, Port });
}
