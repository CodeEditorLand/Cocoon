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

const Out = process.env["LAND_VSCODE_OUT"];

process.env["VSCODE_WILL_SEND_MESSAGE_PORT"] = "1";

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

const ParentPID = Number(process.env["VSCODE_PARENT_PID"] ?? "0");

if (ParentPID > 0) {
	setInterval(() => {
		try {
			process.kill(ParentPID, 0);
		} catch {
			process.exit(0);
		}
	}, 1000).unref();
}

const Port = {
	on(Event: string, Callback: (Event: { data: Uint8Array }) => void) {
		if (Event === "message") Pending.push(Callback);
	},

	postMessage(Value: Uint8Array) {
		const Bytes = Buffer.from(Value);

		const Header = Buffer.alloc(4);

		Header.writeUInt32BE(Bytes.length, 0);

		WriteFrame(Buffer.concat([Header, Bytes]));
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
