/**
 * # Cocoon/Test/Socket.test.ts: IPC listener boundary gate.
 *
 * @module Test/Socket
 *
 * ## Contract
 *
 * - `PipePath builds win32 named pipe and unix socket paths`: `win32` yields
 *   `\\.\pipe\land-exthost-<ID>`; other platforms yield
 *   `os.tmpdir()/land-exthost-<ID>.sock`.
 * - `Listen accepts a connection, delivers it once and cleans up`: a client
 *   connects to the explicit short pipe path, `OnConnection` fires with the
 *   server-side socket, data flows, and `Cleanup()` destroys the socket, closes
 *   the server and removes the pipe file on POSIX; a second `Cleanup()` is a
 *   no-op. On win32 the listener uses the named-pipe path from `PipePath`.
 * - `MUST` remove the pipe file on cleanup.
 *
 * ## Limits
 *
 * - Uses an explicit short `/tmp` socket path because macOS limits unix socket
 *   paths to ~104 bytes and `os.tmpdir()` is long. Windows named pipes are not
 *   filesystem entries, so the on-disk existence assertions apply only to
 *   POSIX sockets.
 * - Does not run the handshake or import the extension host.
 */

import fs from "node:fs";

import net from "node:net";

import os from "node:os";

import path from "node:path";

import { describe, expect, it } from "vitest";

import { Listen, PipePath } from "../Source/Protocol/Socket.js";

describe("Socket boundary", () => {
	it("PipePath builds win32 named pipe and unix socket paths", () => {
		expect(PipePath("win32", "abc")).toBe("\\\\.\\pipe\\land-exthost-abc");

		expect(PipePath("darwin", "abc")).toBe(
			path.join(os.tmpdir(), "land-exthost-abc.sock"),
		);

		expect(PipePath("linux", "abc")).toBe(
			path.join(os.tmpdir(), "land-exthost-abc.sock"),
		);

		expect(PipePath("darwin")).toContain("land-exthost-");

		expect(PipePath("win32")).toContain("\\\\.\\pipe\\land-exthost-");
	});

	it("Listen accepts a connection, delivers it once and cleans up", async () => {
		const ID = `cocoon-socket-${process.pid}-${Date.now()}`;

		const IsWindows = process.platform === "win32";

		const Pipe = IsWindows
			? PipePath("win32", ID)
			: `/tmp/${ID}.sock`;

		const Listener = await Listen(Pipe);

		if (!IsWindows) expect(fs.existsSync(Pipe)).toBe(true);

		const Received = new Promise<net.Socket>((Resolve) => {
			Listener.OnConnection((Socket) => Resolve(Socket));
		});

		const Client = net.connect(Pipe);

		await new Promise<void>((Resolve) => Client.once("connect", Resolve));

		const ServerSocket = await Received;

		const Echo = new Promise<string>((Resolve) => {
			ServerSocket.once("data", (Chunk) =>
				Resolve(Chunk.toString("utf8")),
			);

			ServerSocket.write("pong");
		});

		Client.write("ping");

		expect(await Echo).toBe("ping");

		expect(
			await new Promise<string>((Resolve) => {
				Client.once("data", (Chunk) => Resolve(Chunk.toString("utf8")));
			}),
		).toBe("pong");

		Listener.Cleanup();

		Listener.Cleanup();

		if (!IsWindows) expect(fs.existsSync(Pipe)).toBe(false);

		expect(ServerSocket.destroyed).toBe(true);

		Client.destroy();
	});
});
