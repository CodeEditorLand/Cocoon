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
 * - `TransportPlan(Name?, Env?) -> { Name, Mode, Supported, Reason }`: runtime
 *   transport selection from `Source/Configuration/Variants.ts`
 *   `TransportFor`/`TransportVariants`: `Pipe` and `Bridge` -> `Listen`,
 *   `InheritedSocket` -> `InheritedFd`, `MessagePort` -> `MessagePort`
 *   (worker_threads hosting), `Stdio` -> `Stdio` (stdio-framed child), unknown
 *   -> `Unsupported` (all supported modes are implemented).
 * - `SocketSource(Env?) -> { Mode: "Listen", Pipe } | { Mode: "InheritedFd", Fd }`:
 *   `Listen` uses `LAND_EXTHOST_SOCKET` when set, else `PipePath()`;
 *   `InheritedFd` parses the inherited fd (missing -> `Cocoon:Transport:
 *   InheritedSocket:MissingFd`, non-integer/negative -> `...:InvalidFd`); a
 *   non-socket plan (`MessagePort`/`Stdio`/`Unsupported`) throws
 *   `Cocoon:Transport:<Name>:NotSocket` before any socket.
 * - `Inherited(Fd) -> net.Socket`: wraps an inherited socket fd as a connected
 *   `net.Socket` (no listener).
 * - `Listen(Pipe?) -> Promise<Listener>`: creates a `net.Server`, listens on
 *   `Pipe` (default `PipePath()`), tracks accepted sockets, and refuses to
 *   resolve when `listen` fails (`error` event rejects). After listening, a
 *   server `error` is logged instead of escaping as an uncaught event.
 * - `Listener.OnConnection(Next)`: registers the connection handler; a socket
 *   accepted before registration stays open but is not handed to a handler.
 *   Accepted socket errors are logged without escaping as uncaught events.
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

import { RouteFromEnv } from "../Configuration/Route.js";

import { TransportFor, TransportVariants } from "../Configuration/Variants.js";

/** Runtime transport selection for the extension-host connection. */
export interface TransportSelection {

	readonly Name: string;

	readonly Mode:
		"Listen" | "InheritedFd" | "MessagePort" | "Stdio" | "Unsupported";

	readonly Supported: boolean;

	readonly Reason: string;
}

/** Resolves the transport plan for `Name` (default: the route transport). */
export function TransportPlan(
	Name?: string,

	Env: NodeJS.ProcessEnv = process.env,
): TransportSelection {

	const Resolved = Name ?? TransportFor(RouteFromEnv(Env), Env).Name;

	const Reason =
		TransportVariants[Resolved]?.Reason ?? `unknown transport: ${Resolved}`;

	if (Resolved === "Pipe" || Resolved === "Bridge") {
		return { Mode: "Listen", Name: Resolved, Reason, Supported: true };
	}

	if (Resolved === "InheritedSocket") {
		return {
			Mode: "InheritedFd",

			Name: Resolved,

			Reason,

			Supported: true,
		};
	}

	if (Resolved === "MessagePort") {
		return {
			Mode: "MessagePort",

			Name: Resolved,

			Reason,

			Supported: true,
		};
	}

	if (Resolved === "Stdio") {
		return {
			Mode: "Stdio",

			Name: Resolved,

			Reason,

			Supported: true,
		};
	}

	return {
		Mode: "Unsupported",

		Name: Resolved,

		Reason,

		Supported: false,
	};
}

/** Socket source for the selected transport (listener path or inherited fd). */
export type SocketSelection =
	| { readonly Mode: "Listen"; readonly Pipe: string }

	| { readonly Mode: "InheritedFd"; readonly Fd: number };

/** Resolves the socket source for the selected transport. */
export function SocketSource(
	Env: NodeJS.ProcessEnv = process.env,
): SocketSelection {

	const Plan = TransportPlan(undefined, Env);

	if (
		Plan.Mode === "Unsupported" ||
		Plan.Mode === "MessagePort" ||
		Plan.Mode === "Stdio"
	) {
		throw new Error(`Cocoon:Transport:${Plan.Name}:NotSocket`);
	}

	if (Plan.Mode === "InheritedFd") {
		const Raw = (
			Env["LAND_EXTHOST_FD"] ??
			Env["VSCODE_EXTHOST_FD"] ??
			""
		).trim();

		if (Raw.length === 0) {
			throw new Error("Cocoon:Transport:InheritedSocket:MissingFd");
		}

		const Fd = Number(Raw);

		if (!Number.isInteger(Fd) || Fd < 0) {
			throw new Error(
				`Cocoon:Transport:InheritedSocket:InvalidFd:${Raw}`,
			);
		}

		return { Fd, Mode: "InheritedFd" };
	}

	const Custom = Env["LAND_EXTHOST_SOCKET"]?.trim();

	return {
		Mode: "Listen",

		Pipe: Custom && Custom.length > 0 ? Custom : PipePath(),
	};
}

/** Wraps an inherited socket fd as a connected `net.Socket` (no listener). */
export function Inherited(Fd: number): net.Socket {

	return new net.Socket({ fd: Fd, readable: true, writable: true });
}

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
}
