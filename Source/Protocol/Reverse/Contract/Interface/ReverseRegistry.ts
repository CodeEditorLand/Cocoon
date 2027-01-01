/**
 * # Cocoon/Source/Protocol/Reverse/Contract/Interface/ReverseRegistry.ts: ReverseRegistry.
 *
 * @module Protocol/Reverse/Contract/Interface/ReverseRegistry
 */

import type ReverseRoute from "./ReverseRoute.js";

/** Runtime reverse dispatch tables derived from the generated descriptors, generated adapters and descriptor-bound handler rows. */

export default interface ReverseRegistry {
	readonly Notifications: Readonly<Record<string, ReverseRoute>>;

	readonly Requests: Readonly<Record<string, ReverseRoute>>;

	/** Generated descriptors (`Kind|Key`) with neither a descriptor-bound handler nor a generated adapter. */
	readonly Unbound: readonly string[];

	/** Handler descriptors (`Kind|Key`) without a matching generated descriptor row. */
	readonly Undeclared: readonly string[];

	/** Generated descriptor rows (`Kind|Key`) declared more than once. */
	readonly DuplicateDescriptors: readonly string[];

	/** Descriptor-bound handler rows (`Kind|Key`) attached more than once. */
	readonly DuplicateHandlers: readonly string[];

	/** Hand handler keys (`Kind|Key`) with no generated descriptor row. */
	readonly MissingDescriptors: readonly string[];

	/** Handler rows (`Kind|Key`) whose Kind/Shape/Proxy or NoticeID disagrees with the descriptor. */
	readonly TargetMismatch: readonly string[];
}
