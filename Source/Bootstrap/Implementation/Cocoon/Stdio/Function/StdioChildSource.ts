/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Stdio/Function/StdioChildSource.ts: inline stdio child bootstrap source.
 *
 * @module Bootstrap/Cocoon/Stdio/Function/StdioChildSource
 */

import ProtocolEnvironment from "../../Port/Value/ProtocolEnvironment.js";

/** Inline child bootstrap source (ESM) implementing stdio MessagePort framing. */
export default (): string => {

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
};
