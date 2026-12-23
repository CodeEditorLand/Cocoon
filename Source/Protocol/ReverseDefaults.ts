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
 *   starts at `Running`; `BeginExtensionHostTermination(Method, SessionId?)`
 *   moves `Running` to `ShutdownRequested` (or `Reloading` for
 *   `extensionHost.reload`) and returns `false` when already terminating or
 *   exited, so duplicate/retried notifications never send a second terminate
 *   frame (each extension is deactivated at most once);
 *   `AbortExtensionHostTermination` reverts a failed send; `MarkExtensionHostDeactivating`,
 *   `MarkExtensionHostFlushed`, `MarkExtensionHostExited` and
 *   `MarkExtensionHostReattached` record the later phases;
 *   `ExtensionHostLifecycleSnapshot` returns the plain JSON view
 *   (`State`, `Previous`, `Method`, `SessionId`, `Since`, `Transitions`,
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
 */

import path from "node:path";

import { pathToFileURL } from "node:url";

import { ResolveOut } from "./Rest.js";

/** Workbench runtime classes loaded from the Rest output. */
export interface BridgeRuntime {

	readonly VSBuffer?: any;

	readonly SerializableObjectWithBuffers?: any;

	readonly MessageType?: any;

	readonly createMessageOfType?: (Type: number) => any;
}

let RuntimePromise: Promise<BridgeRuntime | undefined> | undefined;

/** Loads the workbench buffer/proxy/protocol classes from the Rest output. */
export function LoadBridgeRuntime(): Promise<BridgeRuntime | undefined> {
	if (!RuntimePromise) {
		RuntimePromise = (async () => {
			try {
				const Root =
					(globalThis as any)._VSCODE_FILE_ROOT ?? ResolveOut();

				if (typeof Root !== "string" || Root.length === 0) {
					return undefined;
				}

				const Load = async (Relative: string): Promise<any> => {
					try {
						return await import(
							pathToFileURL(path.join(Root, Relative)).href
						);
					} catch {
						return undefined;
					}
				};

				const BufferModule = await Load("vs/base/common/buffer.js");

				const ProxyModule = await Load(
					"vs/workbench/services/extensions/common/proxyIdentifier.js",
				);

				const ProtocolModule = await Load(
					"vs/workbench/services/extensions/common/extensionHostProtocol.js",
				);

				if (
					!BufferModule?.VSBuffer &&
					!ProxyModule?.SerializableObjectWithBuffers &&
					!ProtocolModule?.MessageType
				) {
					return undefined;
				}

				return {
					createMessageOfType: ProtocolModule?.createMessageOfType,

					MessageType: ProtocolModule?.MessageType,

					SerializableObjectWithBuffers:
						ProxyModule?.SerializableObjectWithBuffers,

					VSBuffer: BufferModule?.VSBuffer,
				};
			} catch {
				return undefined;
			}
		})().then((Runtime) => {
			// Allow a later call to retry after the Rest output becomes
			// available (for example when `_VSCODE_FILE_ROOT` is set late).
			if (!Runtime) RuntimePromise = undefined;

			return Runtime;
		});
	}

	return RuntimePromise;
}

/** Decodes one base64 string into bytes (`undefined` when unsupported). */
export function DecodeBase64(Base64: string): Uint8Array | undefined {
	const NodeBuffer = (globalThis as any).Buffer;

	if (NodeBuffer?.from) {
		return new Uint8Array(NodeBuffer.from(Base64, "base64"));
	}

	if (typeof atob === "function") {
		try {
			const Binary = atob(Base64);

			const Decoded = new Uint8Array(Binary.length);

			for (let Index = 0; Index < Binary.length; Index += 1) {
				Decoded[Index] = Binary.charCodeAt(Index);
			}

			return Decoded;
		} catch {
			return undefined;
		}
	}

	return undefined;
}

/** Base64-encodes bytes (`Buffer` when available, else `btoa`). */
export function EncodeBytesBase64(Bytes: Uint8Array): string {
	const NodeBuffer = (globalThis as any).Buffer;

	if (NodeBuffer?.from) {
		return NodeBuffer.from(
			Bytes.buffer,
			Bytes.byteOffset,
			Bytes.byteLength,
		).toString("base64");
	}

	if (typeof btoa === "function") {
		let Binary = "";

		const Chunk = 0x2000;

		for (let Offset = 0; Offset < Bytes.length; Offset += Chunk) {
			const Part = Bytes.subarray(Offset, Offset + Chunk);

			for (let Index = 0; Index < Part.length; Index += 1) {
				Binary += String.fromCharCode(Part[Index]!);
			}
		}

		return btoa(Binary);
	}

	throw new Error("Cocoon:Buffers:Base64Unavailable");
}

/** Extracts bytes from one buffer-shaped value. */
export function BufferBytes(Value: unknown): Uint8Array | undefined {
	if (Value === null || Value === undefined) return undefined;

	if (typeof Value === "string") return DecodeBase64(Value);

	if (typeof ArrayBuffer !== "undefined" && Value instanceof ArrayBuffer) {
		return new Uint8Array(Value);
	}

	if (ArrayBuffer.isView(Value)) {
		return new Uint8Array(
			Value.buffer,
			Value.byteOffset,
			Value.byteLength,
		);
	}

	if (Array.isArray(Value)) {
		if (Value.every((Each) => typeof Each === "number")) {
			return Uint8Array.from(Value as number[]);
		}

		return undefined;
	}

	if (typeof Value === "object") {
		const Record = Value as Record<string, unknown>;

		if (Record["buffer"] !== undefined) {
			const FromBuffer = BufferBytes(Record["buffer"]);

			if (FromBuffer) return FromBuffer;
		}

		if (typeof Record["base64"] === "string") {
			return DecodeBase64(Record["base64"]);
		}

		if (typeof Record["data"] === "string") {
			return DecodeBase64(Record["data"]);
		}

		if (Record["data"] !== undefined) {
			const FromData = BufferBytes(Record["data"]);

			if (FromData) return FromData;
		}

		if (typeof Record["bytes"] === "string") {
			return DecodeBase64(Record["bytes"]);
		}

		if (Record["bytes"] !== undefined) {
			const FromBytes = BufferBytes(Record["bytes"]);

			if (FromBytes) return FromBytes;
		}
	}

	return undefined;
}

/** Normalizes one explicit buffer list (never synthesizes a buffer). */
export function NormalizeBufferList(Value: unknown): Uint8Array[] {
	if (Value === null || Value === undefined) return [];

	if (Array.isArray(Value)) {
		if (
			Value.length > 0 &&
			Value.every((Each) => typeof Each === "number")
		) {
			return [Uint8Array.from(Value as number[])];
		}

		const Out: Uint8Array[] = [];

		for (const Each of Value) {
			const Bytes = BufferBytes(Each);

			if (Bytes) Out.push(Bytes);
		}

		return Out;
	}

	if (typeof Value === "object") {
		const Record = Value as Record<string, unknown>;

		if (Record["buffers"] !== undefined) {
			return NormalizeBufferList(Record["buffers"]);
		}

		if (Record["transfer"] !== undefined) {
			return NormalizeBufferList(Record["transfer"]);
		}

		if (Record["arrayBuffers"] !== undefined) {
			return NormalizeBufferList(Record["arrayBuffers"]);
		}
	}

	const Single = BufferBytes(Value);

	return Single ? [Single] : [];
}

/** Base64-encodes one buffer-shaped value for JSON forwarding. */
export function EncodeBufferBase64(Value: unknown): string | undefined {
	const Bytes = BufferBytes(Value);

	return Bytes ? EncodeBytesBase64(Bytes) : undefined;
}

/**
 * Builds the `$onMessage` buffer argument: `{ value: [] }` for an empty list or
 * a `SerializableObjectWithBuffers` holding real `VSBuffer` entries.
 */
export async function CreateSerializableBuffers(
	BytesList: Uint8Array[],
): Promise<any | undefined> {
	if (BytesList.length === 0) return { value: [] };

	const Runtime = await LoadBridgeRuntime();

	if (!Runtime?.VSBuffer || !Runtime?.SerializableObjectWithBuffers) {
		return undefined;
	}

	const VSBuffer = Runtime.VSBuffer!;

	const Wrapper = Runtime.SerializableObjectWithBuffers!;

	const Buffers = BytesList.map((Bytes) => VSBuffer.wrap(Bytes));

	return new Wrapper(Buffers);
}

/** Sends the vanilla ext-host `Terminate` frame through the RPC protocol. */
export async function SendExtensionHostTerminate(
	RPC: any,
): Promise<boolean> {
	const Runtime = await LoadBridgeRuntime();

	if (!Runtime) return false;

	const Protocol = RPC?._protocol ?? RPC?.protocol;

	if (!Protocol || typeof Protocol.send !== "function") return false;

	let Message: any;

	if (
		Runtime.MessageType &&
		typeof Runtime.createMessageOfType === "function"
	) {
		Message = Runtime.createMessageOfType(Runtime.MessageType.Terminate);
	} else if (Runtime.VSBuffer) {
		// Vanilla `createMessageOfType(Terminate)` writes byte 3 (see
		// `extensionHostProtocol.js` `isMessageOfType`); fall back to the raw
		// wire byte when only `VSBuffer` is available.
		Message = Runtime.VSBuffer.alloc(1);

		Message.writeUInt8(3, 0);
	} else {
		return false;
	}

	Protocol.send(Message);

	return true;
}

/** Extension-host lifecycle states (Cocoon side of shutdown/reload). */
export type ExtensionHostLifecycleState =
	| "Running"
	| "ShutdownRequested"
	| "Deactivating"
	| "Flushed"
	| "Exited"
	| "Reloading"
	| "Reattached";

/** Plain JSON view of the current extension-host lifecycle. */
export interface ExtensionHostLifecycleSnapshotShape {

	readonly State: ExtensionHostLifecycleState;

	readonly Previous: ExtensionHostLifecycleState | null;

	readonly Method: string | null;

	readonly SessionId: string | null;

	readonly Since: number;

	readonly Transitions: number;

	readonly PendingStorage: number;

	readonly TerminateSent: boolean;
}

/** Mutable lifecycle cell behind the snapshot. */
interface LifecycleCell {

	State: ExtensionHostLifecycleState;

	Previous: ExtensionHostLifecycleState | null;

	Method: string | null;

	SessionId: string | null;

	Since: number;

	Transitions: number;

	TerminateSent: boolean;
}

/** Legal transitions of the extension-host lifecycle state machine. */
const LifecycleTransitions: Readonly<
	Record<ExtensionHostLifecycleState, readonly ExtensionHostLifecycleState[]>
> = {

	Deactivating: ["Flushed", "Exited"],

	Exited: ["Reattached", "Running"],

	Flushed: ["Exited"],

	Reattached: ["Running", "ShutdownRequested", "Reloading", "Exited"],

	Reloading: ["Deactivating", "Flushed", "Exited"],

	Running: ["ShutdownRequested", "Reloading", "Deactivating", "Exited"],

	ShutdownRequested: ["Deactivating", "Flushed", "Exited"],
};

/** Builds a fresh `Running` lifecycle cell. */
function NewLifecycleCell(): LifecycleCell {

	return {
		Method: null,

		Previous: null,

		SessionId: null,

		Since: Date.now(),

		State: "Running",

		TerminateSent: false,

		Transitions: 0,
	};
}

let LifecycleCell: LifecycleCell = NewLifecycleCell();

/** In-flight storage RPCs (`$setValue`/`$initializeExtensionStorage`). */
let PendingStorageCalls = 0;

/** Waiters woken when the last pending storage RPC settles. */
const StorageFlushWaiters: Array<() => void> = [];

/** Moves the lifecycle cell to `Next` when the transition is legal. */
function TransitionLifecycle(Next: ExtensionHostLifecycleState): boolean {

	const Current = LifecycleCell.State;

	if (Current === Next) return true;

	const Allowed = LifecycleTransitions[Current] ?? [];

	if (!Allowed.includes(Next)) {
		console.warn(
			`[cocoon] ext-host lifecycle: refused ${Current} -> ${Next}`,
		);

		return false;
	}

	LifecycleCell.Previous = Current;

	LifecycleCell.State = Next;

	LifecycleCell.Since = Date.now();

	LifecycleCell.Transitions += 1;

	return true;
}

/** Resets the lifecycle cell to `Running` for a new protocol session. */
export function ResetExtensionHostLifecycle(): void {

	LifecycleCell = NewLifecycleCell();
}

/** Whether a terminate frame was requested and the exit is still pending. */
export function IsExtensionHostTerminating(): boolean {

	const State = LifecycleCell.State;

	return (
		State === "ShutdownRequested" ||
		State === "Reloading" ||
		State === "Deactivating" ||
		State === "Flushed"
	);
}

/**
 * Records a shutdown/reload request before the terminate frame is sent.
 *
 * Returns `false` when the host is already terminating or has exited, so a
 * duplicate/retried notification is a no-op and never sends a second frame.
 */
export function BeginExtensionHostTermination(
	Method: string,
	SessionId?: string,
): boolean {

	if (LifecycleCell.State === "Exited") return false;

	if (IsExtensionHostTerminating()) return false;

	const Target: ExtensionHostLifecycleState =
		Method === "extensionHost.reload" ? "Reloading" : "ShutdownRequested";

	if (!TransitionLifecycle(Target)) return false;

	LifecycleCell.Method = Method;

	LifecycleCell.SessionId =
		typeof SessionId === "string" && SessionId.length > 0
			? SessionId
			: null;

	LifecycleCell.TerminateSent = false;

	return true;
}

/** Reverts a shutdown/reload request whose terminate frame was not sent. */
export function AbortExtensionHostTermination(): void {

	LifecycleCell.Previous = LifecycleCell.State;

	LifecycleCell.State = "Running";

	LifecycleCell.Method = null;

	LifecycleCell.SessionId = null;

	LifecycleCell.TerminateSent = false;

	LifecycleCell.Since = Date.now();

	LifecycleCell.Transitions += 1;
}

/** Records that the terminate frame was accepted by the RPC protocol. */
export function MarkExtensionHostDeactivating(): void {

	LifecycleCell.TerminateSent = true;

	TransitionLifecycle("Deactivating");
}

/** Records that deactivation finished and storage was flushed. */
export function MarkExtensionHostFlushed(): void {

	TransitionLifecycle("Flushed");
}

/** Records that the extension-host process is exiting. */
export function MarkExtensionHostExited(): void {

	TransitionLifecycle("Exited");
}

/** Records that a fresh session reattached after a reload. */
export function MarkExtensionHostReattached(): void {

	TransitionLifecycle("Reattached");
}

/** Returns the plain JSON lifecycle view (for the debug health snapshot). */
export function ExtensionHostLifecycleSnapshot(): ExtensionHostLifecycleSnapshotShape {

	return {
		Method: LifecycleCell.Method,

		PendingStorage: PendingStorageCalls,

		Previous: LifecycleCell.Previous,

		SessionId: LifecycleCell.SessionId,

		Since: LifecycleCell.Since,

		State: LifecycleCell.State,

		TerminateSent: LifecycleCell.TerminateSent,

		Transitions: LifecycleCell.Transitions,
	};
}

/**
 * Counts one in-flight storage RPC and wakes flush waiters when it settles.
 *
 * Returns the original promise/value unchanged so the RPC protocol still
 * observes the same reply or rejection.
 */
export function TrackExtensionHostStorageCall(Result: any): any {

	if (!Result || typeof Result.then !== "function") return Result;

	PendingStorageCalls += 1;

	const Done = (): void => {

		if (PendingStorageCalls > 0) PendingStorageCalls -= 1;

		if (PendingStorageCalls === 0) {
			for (const Wake of StorageFlushWaiters.splice(0)) Wake();
		}
	};

	try {
		Result.then(Done, Done);
	} catch {
		Done();
	}

	return Result;
}

/**
 * Waits for every tracked storage RPC to settle, after one event-loop tick so
 * a zero-delay memento scheduler can enqueue its `$setValue` call.
 */
export async function WaitForExtensionHostStorageFlush(
	TimeoutMilliseconds: number,
): Promise<boolean> {

	const Budget = Math.max(
		0,

		Number.isFinite(TimeoutMilliseconds) ? TimeoutMilliseconds : 0,
	);

	const Tick = Math.min(25, Budget);

	if (Tick > 0) {
		await new Promise<void>((Resolve) => setTimeout(Resolve, Tick));
	}

	if (PendingStorageCalls === 0) return true;

	const Remaining = Math.max(0, Budget - Tick);

	let Wake: (() => void) | undefined;

	let Timer: ReturnType<typeof setTimeout> | undefined;

	const Flushed = new Promise<boolean>((Resolve) => {
		Wake = () => Resolve(true);

		StorageFlushWaiters.push(Wake);
	});

	const TimedOut = new Promise<boolean>((Resolve) => {
		Timer = setTimeout(() => Resolve(false), Remaining);
	});

	const Result = await Promise.race([Flushed, TimedOut]);

	if (Timer !== undefined) clearTimeout(Timer);

	if (!Result && Wake) {
		const Index = StorageFlushWaiters.indexOf(Wake);

		if (Index >= 0) StorageFlushWaiters.splice(Index, 1);
	}

	return Result;
}
