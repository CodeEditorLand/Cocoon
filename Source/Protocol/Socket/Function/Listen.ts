/**
 * # Cocoon/Source/Protocol/Socket/Function/Listen.ts: listens on an IPC pipe with cleanup.
 *
 * @module Protocol/Socket/Function/Listen
 */

import fs from "node:fs";

import net from "node:net";

import type Listener from "../Interface/Listener.js";

import PipePath from "./PipePath.js";

/** Listens on `Pipe` and returns a listener with cleanup. */
export default (async (Pipe: string = PipePath()): Promise<Listener> => {
	const Server = net.createServer();

	await new Promise<void>((Resolve, Reject) => {
		const OnError = (Error: Error): void => {
			Server.removeListener("listening", OnListening);

			Reject(Error);
		};

		const OnListening = (): void => {
			Server.removeListener("error", OnError);

			Resolve();
		};

		Server.once("error", OnError);

		Server.once("listening", OnListening);

		Server.listen(Pipe);
	});

	Server.on("error", (Error: Error) => {
		console.error("[cocoon] socket listener error:", Error);
	});

	const Sockets = new Set<net.Socket>();

	let Closing = false;

	let Handler: ((Socket: net.Socket) => void) | null = null;

	Server.on("connection", (Socket: net.Socket) => {
		Sockets.add(Socket);

		Socket.on("close", () => Sockets.delete(Socket));

		Socket.on("error", (Error: Error) => {
			console.error("[cocoon] accepted socket error:", Error);
		});

		Handler?.(Socket);
	});

	const Cleanup = (): void => {
		if (Closing) return;

		Closing = true;

		for (const Socket of Sockets) {
			try {
				Socket.destroy();
			} catch {}
		}

		Sockets.clear();

		try {
			Server.close();
		} catch {}

		try {
			fs.rmSync(Pipe, { force: true });
		} catch {}
	};

	return {
		Cleanup,

		Pipe,

		Server,

		OnConnection(Next: (Socket: net.Socket) => void): void {
			Handler = Next;
		},
	};
});
