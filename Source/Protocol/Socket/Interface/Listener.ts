/**
 * # Cocoon/Source/Protocol/Socket/Interface/Listener.ts: active IPC listener shape.
 *
 * @module Protocol/Socket/Interface/Listener
 */

import type net from "node:net";

/** Active IPC listener with idempotent cleanup. */
export default interface Listener {

	/** Underlying server. */
	Server: net.Server;

	/** Pipe or socket path the server listens on. */
	Pipe: string;

	/** Destroys tracked sockets, closes the server and removes the pipe file. */
	Cleanup(): void;

	/** Registers the handler for accepted connections. */
	OnConnection(Next: (Socket: net.Socket) => void): void;
}
