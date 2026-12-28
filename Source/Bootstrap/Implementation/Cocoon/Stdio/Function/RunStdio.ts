/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Stdio/Function/RunStdio.ts: spawns the extension-host child over stdio framing.
 *
 * @module Bootstrap/Cocoon/Stdio/Function/RunStdio
 */

import { spawn } from "node:child_process";

import ResolveEntryFile from "../../Entry/Function/ResolveEntryFile.js";

import ExitCodeName from "../../Lifecycle/Function/ExitCodeName.js";

import TerminateChild from "../../Lifecycle/Function/TerminateChild.js";

import ProtocolEnvironment from "../../Port/Value/ProtocolEnvironment.js";

import RunPort from "../../Port/Function/RunPort.js";

import type MessagePortLike from "../../Port/Interface/MessagePortLike.js";

import type StdioRunOptions from "../Interface/StdioRunOptions.js";

/** Spawns the extension-host child and runs the handshake over stdio framing. */
export default async (Options: StdioRunOptions): Promise<() => void> => {
	const Child = spawn(
		process.execPath,

		[ResolveEntryFile("Stdio/Entry/StdioChildEntry.js")],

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
};
