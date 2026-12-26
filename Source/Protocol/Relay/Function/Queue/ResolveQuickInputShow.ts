/**
 * # Cocoon/Source/Protocol/Relay/Function/Queue/ResolveQuickInputShow.ts: resolves one pending one-shot `$show` promise.
 *
 * @module Protocol/Relay/Function/Queue/ResolveQuickInputShow
 */

import State from "../../Value/State.js";

import ResolvePending from "./ResolvePending.js";

/** Resolve one pending one-shot `$show` promise (`false` when unknown). */
export default (Instance: number, Result: any): boolean => {

	return ResolvePending(State.QuickInputShowPending, Instance, Result);
};
