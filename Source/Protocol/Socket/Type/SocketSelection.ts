/**
 * # Cocoon/Source/Protocol/Socket/Type/SocketSelection.ts: socket source for the selected transport.
 *
 * @module Protocol/Socket/Type/SocketSelection
 */

/** Socket source for the selected transport (listener path or inherited fd). */
type Type =
	| { readonly Mode: "Listen"; readonly Pipe: string }

	| { readonly Mode: "InheritedFd"; readonly Fd: number };

export type { Type as default };
