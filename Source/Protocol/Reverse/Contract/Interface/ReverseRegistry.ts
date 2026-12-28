/**
 * # Cocoon/Source/Protocol/Reverse/Contract/Interface/ReverseRegistry.ts: ReverseRegistry.
 *
 * @module Protocol/Reverse/Contract/Interface/ReverseRegistry
 */

import type ReverseRoute from "./ReverseRoute.js";

/** Runtime reverse dispatch tables derived from the generated route manifest. */

export default interface ReverseRegistry {

	readonly Notifications: Readonly<Record<string, ReverseRoute>>;

	readonly Requests: Readonly<Record<string, ReverseRoute>>;
}
