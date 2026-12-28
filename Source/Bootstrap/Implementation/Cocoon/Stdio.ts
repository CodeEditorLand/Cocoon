/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Stdio.ts: stdio-framed child hosting.
 *
 * @module Bootstrap/Cocoon/Stdio
 *
 * ## Contract
 *
 * - `Stdio/Entry/StdioChildEntry.ts` (compiled to
 *   `Target/.../Stdio/Entry/StdioChildEntry.js`): real ESM child bootstrap module
 *   spawned by `RunStdio` as a child file; it
 *   - sets `VSCODE_WILL_SEND_MESSAGE_PORT=1` and `_VSCODE_FILE_ROOT` from
 *     `LAND_VSCODE_OUT`;
 *   - installs `process.parentPort` delivering one fake port whose
 *     `on("message")` emits `{ data }` from 4-byte big-endian length-prefixed
 *     frames on stdin and whose `postMessage(bytes)` writes the same framing to
 *     the real stdout (logs are redirected to stderr so framing stays clean);
 *   - imports `vs/workbench/api/node/extensionHostProcess.js` from `Out`.
 * - `RunStdio({ Out, InitData, Load, Start }) -> Promise<() => void>`: spawns
 *   `node <StdioChildEntry.js>` with `stdio: ["pipe","pipe","inherit"]`, frames
 *   child stdout into `onMessage` and frames
 *   `Send` into child stdin, runs `RunPort`, and returns cleanup that ends child
 *   stdin and waits up to `Lifecycle.TerminationBudgetMs` for exit before
 *   SIGKILL (timer unref'd, cleared on exit).
 * - Spawn/exit/stdin/stdout errors are logged without escaping as uncaught
 *   events; child exit or spawn error closes the parent port and notifies
 *   `RunPort` through `onClose`.
 * - `MUST` use 4-byte big-endian length prefixes on both directions and keep
 *   stdout frame-only in the child.
 *
 * ## Limits
 *
 * - Spawns one child process per host; no reconnect/back-pressure.
 * - Child logs go to inherited stderr; stdout is reserved for frames.
 *
 * The implementation lives in `Bootstrap/Implementation/Cocoon/Stdio/`; this
 * module is the compatibility barrel re-exporting the interface and functions.
 */

export type { default as StdioRunOptions } from "./Stdio/Interface/StdioRunOptions.js";

export { default as RunStdio } from "./Stdio/Function/RunStdio.js";
