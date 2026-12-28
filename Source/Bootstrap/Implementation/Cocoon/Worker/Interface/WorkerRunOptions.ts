/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Worker/Interface/WorkerRunOptions.ts: options for the worker hosting path.
 *
 * @module Bootstrap/Cocoon/Worker/Interface/WorkerRunOptions
 */

/** Options for the worker hosting path. */
export default interface WorkerRunOptions {

	readonly Out: string;

	readonly InitData: any;

	readonly Load: (Out: string, Relative: string) => Promise<any>;

	readonly Start: (RPC: any, MainContext: any, ExtHostContext: any) => void;

	/** Handshake timeout in ms; `0` disables (default `DefaultHandshakeTimeoutMs`). */
	readonly TimeoutMs?: number;
}
