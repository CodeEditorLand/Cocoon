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
 *
 * The implementation lives in `Protocol/Socket/`; this module is the
 * compatibility barrel re-exporting the interfaces, type and functions.
 */

export type { default as TransportSelection } from "./Socket/Interface/TransportSelection.js";

export { default as TransportPlan } from "./Socket/Function/TransportPlan.js";

export type { default as SocketSelection } from "./Socket/Type/SocketSelection.js";

export { default as SocketSource } from "./Socket/Function/SocketSource.js";

export { default as Inherited } from "./Socket/Function/Inherited.js";

export { default as PipePath } from "./Socket/Function/PipePath.js";

export type { default as Listener } from "./Socket/Interface/Listener.js";

export { default as Listen } from "./Socket/Function/Listen.js";
