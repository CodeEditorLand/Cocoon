/**
 * # Cocoon/Source/Protocol/Socket.ts: extension-host IPC listener boundary.
 *
 * @module Protocol/Socket
 *
 * ## Contract
 *
 * - `PipePath(Platform?, ID?) -> string`: `\\.\pipe\land-exthost-<ID>` on
 *   `win32`, `os.tmpdir()/land-exthost-<ID>.sock` elsewhere; `ID` defaults to a
 *   random UUID.
 * - `Listen(Pipe?) -> Promise<Listener>`: creates a `net.Server`, listens on
 *   `Pipe` (default `PipePath()`), tracks accepted sockets, and refuses to
 *   resolve when `listen` fails (`error` event rejects).
 * - `Listener.OnConnection(Next)`: registers the connection handler; a socket
 *   accepted before registration stays open but is not handed to a handler.
 * - `Listener.Cleanup()`: idempotent; destroys tracked sockets, closes the
 *   server and removes the socket file.
 * - `MUST` remove the socket file in `Cleanup()` even when `close()` throws.
 *
 * ## Limits
 *
 * - Does not start the handshake or import the extension host; the composition
 *   root owns that.
 * - Unix socket paths are limited by the OS (~104 bytes on macOS); callers that
 *   pass an explicit `Pipe` own its length.
 * - `Cleanup()` does not await `server.close()`.
 */

import crypto from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";

/** Named pipe (win32) or unix socket path for one extension-host run. */
export function PipePath(
	Platform: NodeJS.Platform = process.platform,

	ID: string = crypto.randomUUID(),
): string {
	return Platform === "win32"
		? `\\\\.\\pipe\\land-exthost-${ID}`
		: path.join(os.tmpdir(), `land-exthost-${ID}.sock`);
}

/** Active IPC listener with idempotent cleanup. */
export interface Listener {
	/** Underlying server. */
	Server: net.Server;

	/** Pipe or socket path the server listens on. */
	Pipe: string;

	/** Destroys tracked sockets, closes the server and removes the pipe file. */
	Cleanup(): void;

	/** Registers the handler for accepted connections. */
	OnConnection(Next: (Socket: net.Socket) => void): void;
}

/** Listens on `Pipe` and returns a listener with cleanup. */
export async function Listen(Pipe: string = PipePath()): Promise<Listener> {
	const Server = net.createServer();

	await new Promise<void>((Resolve, Reject) => {
		Server.once("error", Reject);

		Server.listen(Pipe, Resolve);
	});

	const Sockets = new Set<net.Socket>();

	let Closing = false;

	let Handler: ((Socket: net.Socket) => void) | null = null;

	Server.on("connection", (Socket: net.Socket) => {
		Sockets.add(Socket);

		Socket.on("close", () => Sockets.delete(Socket));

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
}
