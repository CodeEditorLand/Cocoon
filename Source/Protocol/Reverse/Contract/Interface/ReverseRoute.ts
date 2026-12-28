/**
 * # Cocoon/Source/Protocol/Reverse/Contract/Interface/ReverseRoute.ts: ReverseRoute.
 *
 * @module Protocol/Reverse/Contract/Interface/ReverseRoute
 */

import type ReverseState from "./ReverseState.js";

/** One reverse route from a Mountain method to an ext-host proxy call. */

export default interface ReverseRoute {

	readonly Kind: "Notification" | "Request";

	/** `ExtHostContext` key or a selector for panel/view payloads. */
	readonly Shape: string | ((Payload: any) => string);

	/** `$` method on the selected proxy or a selector. */
	readonly Proxy: string | ((Payload: any) => string);

	/** Performs the proxy call and returns its result (ignored for notifications). */
	readonly Run: (
		Payload: any,

		State: ReverseState,
	) => Promise<unknown> | unknown;
}
