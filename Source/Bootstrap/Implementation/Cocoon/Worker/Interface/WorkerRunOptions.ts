/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Worker/Interface/WorkerRunOptions.ts: options for the worker hosting path.
 *
 * @module Bootstrap/Cocoon/Worker/Interface/WorkerRunOptions
 */

import type MessagePortLike from "../../Port/Interface/MessagePortLike.js";

/** Options for the worker hosting path. */
export default interface WorkerRunOptions {
	readonly Out: string;

	readonly InitData: any;

	readonly Load: (Out: string, Relative: string) => Promise<any>;

	readonly Start: (RPC: any, MainContext: any, ExtHostContext: any) => void;

	/** Handshake timeout in ms; `0` disables (default `DefaultHandshakeTimeoutMs`). */
	readonly TimeoutMs?: number;

	/**
	 * Attaches the ext-host sink over the established worker port before
	 * `RunPort` starts the handshake; returns the cleanup that clears it.
	 * The worker path has no ext-host socket, so this hook is how `Main`
	 * registers the worker port as the `Protocol/Server` ext-host sink
	 * (`AttachExtHost`/`DetachExtHost`) and enables the renderer raw relay.
	 */
	readonly AttachExtensionHostSink?: (
		Port: MessagePortLike,
	) => (() => void) | undefined;
}
