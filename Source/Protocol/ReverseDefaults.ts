/**
 * # Cocoon/Source/Protocol/ReverseDefaults.ts: bridge runtime defaults for buffers and lifecycle.
 *
 * @module Protocol/ReverseDefaults
 *
 * ## Contract
 *
 * - `LoadBridgeRuntime() -> Promise<BridgeRuntime | undefined>`: loads the
 *   workbench runtime classes from the same Rest output the hosted ext-host
 *   `RPCProtocol` imports: `VSBuffer` (`vs/base/common/buffer.js`),
 *   `SerializableObjectWithBuffers`
 *   (`vs/workbench/services/extensions/common/proxyIdentifier.js`) and
 *   `MessageType`/`createMessageOfType`
 *   (`vs/workbench/services/extensions/common/extensionHostProtocol.js`).
 *   Returns `undefined` when the Rest output or a class cannot be loaded.
 * - `BufferBytes(Value) -> Uint8Array | undefined`: accepts a base64 string,
 *   `ArrayBuffer`, typed-array view (including Node `Buffer`), `VSBuffer`-like
 *   `{ buffer, byteLength }`, `{ base64 }`, `{ data }`, `{ bytes }` or a byte
 *   number array.
 * - `NormalizeBufferList(Value) -> Uint8Array[]`: normalizes an explicit
 *   buffer list (`buffers`, `transfer`, `arrayBuffers` or a bare buffer) to
 *   byte arrays; an empty/absent list stays empty (no placeholder buffer is
 *   ever synthesized).
 * - `EncodeBytesBase64(Bytes) -> string` / `EncodeBufferBase64(Value) ->
 *   string | undefined`: base64-encodes buffer payloads so they survive the
 *   JSON/Tauri boundary (extension -> webview `$postMessage`).
 * - `CreateSerializableBuffers(BytesList) -> Promise<any>`: returns
 *   `{ value: [] }` for an empty list (the ext-host `$onMessage` shape) and a
 *   real `SerializableObjectWithBuffers` instance holding `VSBuffer` entries
 *   for a non-empty list, so the Cocoon-side `RPCProtocol` serializes them as
 *   `ArgType.SerializedObjectWithBuffers` and the ext host receives
 *   `buffers.value` as `VSBuffer[]`. Returns `undefined` when the runtime
 *   classes are unavailable.
 * - `SendExtensionHostTerminate(RPC) -> Promise<boolean>`: sends the vanilla
 *   `MessageType.Terminate` frame through the Cocoon-side `RPCProtocol`'s
 *   underlying protocol so `extensionHostProcess` calls
 *   `ExtensionHostMain.terminate` (drain extension locks, deactivate every
 *   activated extension, flush storage, exit). Returns `false` when the
 *   runtime classes or the underlying protocol are unavailable.
 * - Extension-host lifecycle state machine (one cell per Cocoon process,
 *   reset by `Main.ts` when a protocol session starts):
 *   `Running -> ShutdownRequested -> Deactivating -> Flushed -> Exited` and
 *   `Running -> Reloading -> Deactivating -> Flushed -> Exited`; `Reattached`
 *   records a new session attached after `Exited`. `ResetExtensionHostLifecycle`
 *   starts at `Running`; `BeginExtensionHostTermination(Method, SessionID?)`
 *   moves `Running` to `ShutdownRequested` (or `Reloading` for
 *   `extensionHost.reload`) and returns `false` when already terminating or
 *   exited, so duplicate/retried notifications never send a second terminate
 *   frame (each extension is deactivated at most once);
 *   `AbortExtensionHostTermination` reverts a failed send; `MarkExtensionHostDeactivating`,
 *   `MarkExtensionHostFlushed`, `MarkExtensionHostExited` and
 *   `MarkExtensionHostReattached` record the later phases;
 *   `ExtensionHostLifecycleSnapshot` returns the plain JSON view
 *   (`State`, `Previous`, `Method`, `SessionID`, `Since`, `Transitions`,
 *   `PendingStorage`, `TerminateSent`). Invalid transitions are refused with a
 *   console warning.
 * - `TrackExtensionHostStorageCall(Result) -> any`: counts one in-flight
 *   `MainThreadStorageShape` RPC (`$setValue`/`$initializeExtensionStorage`/
 *   `$registerExtensionStorageKeysToSync`) and wakes flush waiters when the
 *   last one settles. `WaitForExtensionHostStorageFlush(TimeoutMs) ->
 *   Promise<boolean>` lets zero-delay memento schedulers enqueue their
 *   `$setValue` RPC, then resolves `true` once every tracked storage RPC has
 *   settled or `false` at the timeout; `Main.ts`'s exit gate awaits it before
 *   letting `process.exit` run.
 *
 * ## Limits
 *
 * - Only base64 crosses the JSON boundary; the Tauri/Sky/Mountain senders must
 *   encode their `ArrayBuffer` payloads as base64 before calling Cocoon.
 * - `SendExtensionHostTerminate` is graceful: the ext host's own termination
 *   budget (5 s) bounds deactivation; Mountain owns the hard-kill timeout and
 *   any reload/relaunch after `extensionHost.reload`.
 * - The lifecycle cell is process-wide: it observes one extension host at a
 *   time, and `Reattached` cannot be observed in-process because the vanilla
 *   ext host calls `process.exit` after deactivation; Mountain reports the
 *   post-reload session.
 * - Storage tracking only sees RPCs that pass through `Main.ts`'s Relay hook;
 *   a write whose zero-delay scheduler never runs before the ext host exits is
 *   outside this module's control.
 *
 * The implementation lives in `Protocol/ReverseDefaults/`; this module is the
 * compatibility barrel re-exporting the types, interfaces, values and
 * functions.
 */

export type { default as ExtensionHostLifecycleState } from "./ReverseDefaults/Type/ExtensionHostLifecycleState.js";

export type { default as BridgeRuntime } from "./ReverseDefaults/Interface/BridgeRuntime.js";

export type { default as ExtensionHostLifecycleSnapshotShape } from "./ReverseDefaults/Interface/ExtensionHostLifecycleSnapshotShape.js";

export { default as LoadBridgeRuntime } from "./ReverseDefaults/Function/LoadBridgeRuntime.js";

export { default as DecodeBase64 } from "@codeeditorland/common/Target/Function/DecodeBase64.js";

export { default as EncodeBytesBase64 } from "@codeeditorland/common/Target/Function/EncodeBytesBase64.js";

export { default as BufferBytes } from "@codeeditorland/common/Target/Function/BufferBytes.js";

export { default as NormalizeBufferList } from "./ReverseDefaults/Function/NormalizeBufferList.js";

export { default as EncodeBufferBase64 } from "./ReverseDefaults/Function/EncodeBufferBase64.js";

export { default as CreateSerializableBuffers } from "./ReverseDefaults/Function/CreateSerializableBuffers.js";

export { default as SendExtensionHostTerminate } from "./ReverseDefaults/Function/SendExtensionHostTerminate.js";

export { default as ResetExtensionHostLifecycle } from "./ReverseDefaults/Function/ResetExtensionHostLifecycle.js";

export { default as IsExtensionHostTerminating } from "./ReverseDefaults/Function/IsExtensionHostTerminating.js";

export { default as BeginExtensionHostTermination } from "./ReverseDefaults/Function/BeginExtensionHostTermination.js";

export { default as AbortExtensionHostTermination } from "./ReverseDefaults/Function/AbortExtensionHostTermination.js";

export { default as MarkExtensionHostDeactivating } from "./ReverseDefaults/Function/MarkExtensionHostDeactivating.js";

export { default as MarkExtensionHostFlushed } from "./ReverseDefaults/Function/MarkExtensionHostFlushed.js";

export { default as MarkExtensionHostExited } from "./ReverseDefaults/Function/MarkExtensionHostExited.js";

export { default as MarkExtensionHostReattached } from "./ReverseDefaults/Function/MarkExtensionHostReattached.js";

export { default as ExtensionHostLifecycleSnapshot } from "./ReverseDefaults/Function/ExtensionHostLifecycleSnapshot.js";

export { default as TrackExtensionHostStorageCall } from "./ReverseDefaults/Function/TrackExtensionHostStorageCall.js";

export { default as WaitForExtensionHostStorageFlush } from "./ReverseDefaults/Function/WaitForExtensionHostStorageFlush.js";
