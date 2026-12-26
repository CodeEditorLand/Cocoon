/**
 * # Cocoon/Source/Protocol/Reverse/Contract/Interface/ReverseDispatcher.ts: ReverseDispatcher.
 *
 * @module Protocol/Reverse/Contract/Interface/ReverseDispatcher
 */

import type ReverseCancellationToken from "./ReverseCancellationToken.js";

/** Bound reverse dispatcher for one ext-host RPC connection. */

export default interface ReverseDispatcher {

	Request(
		Method: string,

		Parameters: string,

		Token?: ReverseCancellationToken,
	): Promise<string>;

	Notification(Method: string, Parameters: string): Promise<void>;
}
