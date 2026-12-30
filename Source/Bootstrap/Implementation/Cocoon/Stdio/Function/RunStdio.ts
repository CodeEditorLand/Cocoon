/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Stdio/Function/RunStdio.ts: spawns the extension-host child over stdio framing.
 *
 * @module Bootstrap/Cocoon/Stdio/Function/RunStdio
 */

import { spawn } from "node:child_process";

import { ReadEnvironment } from "@codeeditorland/common/Generated/EnvironmentRegistry/Reader.js";

import ResolveEntryFile from "../../Entry/Function/ResolveEntryFile.js";

import ExitCodeName from "../../Lifecycle/Function/ExitCodeName.js";

import TerminateChild from "../../Lifecycle/Function/TerminateChild.js";

import RunPort from "../../Port/Function/RunPort.js";

import type MessagePortLike from "../../Port/Interface/MessagePortLike.js";

import ProtocolEnvironment from "../../Port/Value/ProtocolEnvironment.js";

import type StdioRunOptions from "../Interface/StdioRunOptions.js";

import EncodeFrame from "./EncodeFrame.js";

import ReadFrame from "./ReadFrame.js";

/** Spawns the extension-host child and runs the handshake over stdio framing. */
export default async (Options: StdioRunOptions): Promise<() => void> => {

	const Child = spawn(
		process.execPath,

		[ResolveEntryFile("Stdio/Entry/StdioChildEntry.js")],

		{
			env: {
				...ReadEnvironment(),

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

		while (true) {
			const Frame = ReadFrame(BufferBytes);

			if (Frame === undefined) break;

			BufferBytes = Frame.Rest;

			for (const Fn of Pending) Fn(Frame.Payload);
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
			try {
				Child.stdin.write(EncodeFrame(Bytes));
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
