/**
 * # Cocoon/Source/Protocol/Reverse/Contract/Interface/ReverseRegistry.ts: ReverseRegistry.
 *
 * @module Protocol/Reverse/Contract/Interface/ReverseRegistry
 */

import type ReverseRoute from "./ReverseRoute.js";

/** Runtime reverse dispatch tables derived from the generated route manifest with typed coverage rows. */

export default interface ReverseRegistry {
	readonly Notifications: Readonly<Record<string, ReverseRoute>>;

	readonly Requests: Readonly<Record<string, ReverseRoute>>;

	/** Generated rows (`Kind|Key`) with neither a hand handler nor a generated adapter. */

	readonly Unbound: readonly string[];

	/** Hand route entries (`Kind|Key`) without a matching generated row. */

	readonly Undeclared: readonly string[];
}
