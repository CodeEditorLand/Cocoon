/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Stdio/Interface/StdioRunOptions.ts: options for the stdio hosting path.
 *
 * @module Bootstrap/Cocoon/Stdio/Interface/StdioRunOptions
 */

/** Options for the stdio hosting path. */
export default interface StdioRunOptions {

	readonly Out: string;

	readonly InitData: any;

	readonly Load: (Out: string, Relative: string) => Promise<any>;

	readonly Start: (RPC: any, MainContext: any, ExtHostContext: any) => void;

	/** Handshake timeout in ms; `0` disables (default `DefaultHandshakeTimeoutMs`). */
	readonly TimeoutMs?: number;
}
