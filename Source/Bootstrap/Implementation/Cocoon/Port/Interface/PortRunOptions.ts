/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Port/Interface/PortRunOptions.ts: options for running the protocol over one port.
 *
 * @module Bootstrap/Cocoon/Port/Interface/PortRunOptions
 */

import type MessagePortLike from "./MessagePortLike.js";

/** Options for running the extension-host protocol over one port. */
export default interface PortRunOptions {

	readonly Out: string;

	readonly InitData: any;

	readonly Load: (Out: string, Relative: string) => Promise<any>;

	readonly Port: MessagePortLike;

	readonly Start: (RPC: any, MainContext: any, ExtHostContext: any) => void;

	/** Handshake timeout in ms; `0` disables (default `DefaultHandshakeTimeoutMs`). */
	readonly TimeoutMs?: number;
}
