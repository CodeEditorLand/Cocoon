// Fixture extension host: full Ready -> InitData -> Initialized -> RPC handshake
// over IPC pipe (in-process Pipe hosting) or process.parentPort (Stdio/worker).
import fs from "node:fs";
import net from "node:net";

import { VSBuffer } from "../../../base/common/buffer.js";
import { PersistentProtocol } from "../../../base/parts/ipc/common/ipc.net.js";
import { NodeSocket } from "../../../base/parts/ipc/node/ipc.net.js";

const Marker = process.env.LAND_ACTIVATION_MARKER ?? "";

const Parity = process.env.LAND_PARITY_MARKER ?? "";

const InitMarker = process.env.LAND_INIT_MARKER ?? "";

const Methods = [];

let Port = null;

let send = () => {};

function RecordMethod(Method) {
	Methods.push(Method);

	if (Parity) fs.writeFileSync(Parity, Methods.join("\n") + "\n");
}

function HandlePayload(raw) {
	const bytes = Buffer.from(raw);

	const text = bytes.toString("utf8");

	if (!text.startsWith("{")) return;

	const data = JSON.parse(text);

	if (data && data.extensions) {
		if (process.env.LAND_HANDSHAKE_MARKER) {
			fs.writeFileSync(process.env.LAND_HANDSHAKE_MARKER, "initialized");
		}

		if (InitMarker) {
			fs.writeFileSync(
				InitMarker,

				[
					`commit=${data.commit}`,

					`version=${data.version}`,

					`parentPid=${data.parentPid}`,

					`extensions=${data.extensions.allExtensions?.length ?? 0}`,
				].join("\n") + "\n",
			);
		}

		send(Buffer.from([1]));

		return;
	}

	if (data && data.method) RecordMethod(data.method);

	if (data && data.method === "$activateByEvent" && Marker) {
		fs.writeFileSync(Marker, String(data.args?.[0] ?? ""));
	}

	send(Buffer.from(JSON.stringify({ id: data.id, result: null }), "utf8"));
}

if (process.parentPort) {
	process.parentPort.on("message", (event) => {
		Port = event.ports[0];

		send = (bytes) => Port.postMessage(bytes);

		Port.on("message", (message) => HandlePayload(message.data));

		Port.postMessage(Buffer.from([2]));

		Port.start();
	});
} else {
	const socket = net.createConnection(process.env.VSCODE_EXTHOST_IPC_HOOK);

	const protocol = new PersistentProtocol({
		socket: new NodeSocket(socket, "extHost"),
	});

	send = (bytes) => protocol.send(VSBuffer.wrap(bytes));

	protocol.onMessage((message) => HandlePayload(message.buffer));

	protocol.send(VSBuffer.wrap(Buffer.from([2])));
}
