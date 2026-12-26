/**
 * # Cocoon/Source/Protocol/Relay/Function/Queue/ResolveQuickInputInput.ts: resolves one pending one-shot `$input` promise.
 *
 * @module Protocol/Relay/Function/Queue/ResolveQuickInputInput
 */

import State from "../../Value/State.js";

import ResolvePending from "./ResolvePending.js";

/** Resolve one pending one-shot `$input` promise (`false` when unknown). */
export default (RequestID: number, Value: any): boolean => {

	return ResolvePending(State.QuickInputInputPending, RequestID, Value);
};
