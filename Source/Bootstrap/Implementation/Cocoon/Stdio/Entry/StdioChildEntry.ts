/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Stdio/Entry/StdioChildEntry.ts: stdio-framed child bootstrap entry.
 *
 * @module Bootstrap/Cocoon/Stdio/Entry/StdioChildEntry
 *
 * ## Contract
 *
 * - Compiled by Rest `Compile` to
 *   `Target/Bootstrap/Implementation/Cocoon/Stdio/Entry/StdioChildEntry.js` and
 *   bundled beside `Main.js` by `prepublishOnly.sh` in Bundle mode; `RunStdio`
 *   spawns it as a real child file (`node <entry>`).
 * - Sets `VSCODE_WILL_SEND_MESSAGE_PORT=1` and `_VSCODE_FILE_ROOT` from
 *   `LAND_VSCODE_OUT`.
 * - Installs `process.parentPort` delivering one fake port whose
 *   `on("message")` emits `{ data }` from 4-byte big-endian length-prefixed
 *   frames on stdin and whose `postMessage(bytes)` writes the same framing to
 *   the real stdout (logs are redirected to stderr so framing stays clean).
 * - Imports `vs/workbench/api/node/extensionHostProcess.js` from `Out`.
 *
 * ## Limits
 *
 * - Spawned once per child host; stdout carries only length-prefixed frames.
 */

import path from "node:path";

import { pathToFileURL } from "node:url";

import {
	ReadEnvironmentText,
	WriteEnvironmentText,
} from "@codeeditorland/common/Generated/EnvironmentRegistry/Reader.js";

import { ReadLandVSCodeOut } from "@codeeditorland/common/Generated/EnvironmentRegistry/Cocoon.js";

import {
	ScheduleInterval,
	SystemClock,
} from "@codeeditorland/common/Target/Function/Clock.js";

import EncodeFrame from "../Function/EncodeFrame.js";

import ReadFrame from "../Function/ReadFrame.js";

const Out = ReadLandVSCodeOut();

WriteEnvironmentText("VSCODE_WILL_SEND_MESSAGE_PORT", "1");

(globalThis as Record<string, unknown>)["_VSCODE_FILE_ROOT"] = Out;

const Stdout = process.stdout as unknown as {

	write(Chunk: unknown, ...Rest: unknown[]): boolean;
};

const Stderr = process.stderr as unknown as {

	write(Chunk: unknown, ...Rest: unknown[]): boolean;
};

const WriteFrame = Stdout.write.bind(Stdout);

Stdout.write = (Chunk, ...Rest) => Stderr.write(Chunk, ...Rest);

const Pending: Array<(Event: { data: Uint8Array }) => void> = [];

let BufferBytes = Buffer.alloc(0);

process.stdin.on("data", (Chunk: Buffer) => {
	BufferBytes = Buffer.concat([BufferBytes, Chunk]);

	while (true) {
		const Frame = ReadFrame(BufferBytes);

		if (Frame === undefined) break;

		BufferBytes = Frame.Rest;

		for (const Fn of Pending) Fn({ data: Frame.Payload });
	}
});

process.stdin.on("end", () => process.exit(0));

process.stdin.resume();

const ParentPID = Number(ReadEnvironmentText("VSCODE_PARENT_PID") ?? "0");

if (ParentPID > 0) {

	ScheduleInterval(
		SystemClock,

		() => {
			try {
				process.kill(ParentPID, 0);
			} catch {
				process.exit(0);
			}
		},

		1000,
	).Unreference();
}

const Port = {

	on(Event: string, Callback: (Event: { data: Uint8Array }) => void) {
		if (Event === "message") Pending.push(Callback);
	},

	postMessage(Value: Uint8Array) {
		WriteFrame(EncodeFrame(Value));
	},

	start() {},
};

(process as unknown as { parentPort?: unknown }).parentPort = {

	on(Event: string, Fn: (Value: { ports: unknown[] }) => void) {
		if (Event === "message") Fn({ ports: [Port] });
	},
};

await import(
	pathToFileURL(
		path.join(Out ?? "", "vs/workbench/api/node/extensionHostProcess.js"),
	).href
);
