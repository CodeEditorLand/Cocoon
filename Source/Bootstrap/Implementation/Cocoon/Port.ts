/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Port.ts: message-port protocol handshake.
 *
 * @module Bootstrap/Cocoon/Port
 *
 * ## Contract
 *
 * - `MessagePortLike`: `{ onMessage(Next), Send(Bytes), Close?(), onClose?() }` - one
 *   message-oriented byte transport (worker_threads MessagePort, stdio framed
 *   child pipes). `onClose?` reports transport loss (worker exit/error, child
 *   exit/spawn error) so `RunPort` can close the host promptly.
 * - `RunPort({ Out, InitData, Load, Port, Start, TimeoutMs? }) -> Promise<() => void>`:
 *   runs the vanilla extension-host handshake over `Port` using the shared
 *   `Protocol/Handshake` `CreateHandshake` state machine:
 *   1. `SendInitData` sends `InitData` as JSON (`VSBuffer.fromString` bytes)
 *      when `MessageType.Ready` arrives;
 *   2. `StartRPC` creates `RPCProtocol` over a `MessagePassing` whose `send`
 *      writes `Message.buffer` through `Port` and whose `onMessage` receives
 *      wrapped `VSBuffer`s, then calls `Start(RPC, MainContext, ExtHostContext)`;
 *   3. once `Handshake.Phase() === "rpc"`, subsequent messages forward to the
 *      RPC listeners.
 *   A stalled handshake is closed after `TimeoutMs` (default
 *   `DefaultHandshakeTimeoutMs`, `0` disables) with
 *   `[cocoon] Cocoon:Handshake:Timeout:<ms>ms`; send/handshake/listener
 *   failures are logged and close the port instead of escaping the callback.
 *   Returns an idempotent cleanup function disposing the handshake timer and
 *   closing `Port`. Closing the port also clears the process-wide ext-host
 *   capture in `Protocol/Relay` (`ResetRelayState`), so a closed or lost
 *   session releases provider registrations, queued events and pending
 *   quick-input promises instead of leaking them into the next session.
 * - `ProtocolEnvironment`: the VS Code MessagePort environment keys
 *   (`VSCODE_WILL_SEND_MESSAGE_PORT=1`) interpolated into the Worker/Stdio
 *   bootstrap sources so the flag is declared once.
 * - `MUST` use the Rest output modules (`VSBuffer`, `RPCProtocol`,
 *   `MainContext`, `ExtHostContext`, `extensionHostProtocol`) via `Load`; no
 *   protocol constants are authored here.
 *
 * ## Limits
 *
 * - One handshake per port; no reconnection or drain back-pressure
 *   (`drain` resolves immediately).
 * - Does not spawn the host; `Worker.ts` (worker_threads) and `Stdio.ts`
 *   (child_process stdio framing) own process creation.
 * - Resets `Protocol/Relay` state on port close, but does not wait for the
 *   ext host to finish deactivation: `Close` is synchronous and the reset
 *   only settles Relay's pending promises locally.
 * - The browser `vs/workbench/api/worker/extensionHostWorker.js` DOM original
 *   is hosted through `RunBrowserWorker`, which installs the thin DOM-worker
 *   shim in `BrowserWorkerSource`, sends the upstream `vscode.init` message
 *   and wraps the `MessagePort` the original posts back as a
 *   `MessagePortLike`; `RunPort` then runs the same Ready -> InitData ->
 *   Initialized -> `RPCProtocol` handshake over it. The browser original's
 *   `IndexedDB`/`caches` globals are not provided under Node `worker_threads`.
 *
 * The implementation lives in `Bootstrap/Implementation/Cocoon/Port/`; this
 * module is the compatibility barrel re-exporting the value, interfaces and
 * function.
 */

export { default as ProtocolEnvironment } from "./Port/Value/ProtocolEnvironment.js";

export type { default as MessagePortLike } from "./Port/Interface/MessagePortLike.js";

export type { default as PortRunOptions } from "./Port/Interface/PortRunOptions.js";

export { default as RunPort } from "./Port/Function/RunPort.js";
